import { Extension } from '@tiptap/core';
import type { CommandProps, Editor } from '@tiptap/core';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import type { EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';

export interface SearchMatch {
  from: number;
  to: number;
}

export interface SearchReplaceState {
  term: string;
  replacement: string;
  caseSensitive: boolean;
  matches: SearchMatch[];
  /** Índice de la coincidencia activa, o -1 si no hay. */
  current: number;
  decorations: DecorationSet;
}

interface SearchMeta {
  term?: string;
  replacement?: string;
  caseSensitive?: boolean;
  current?: number;
  /** Tras reemplazar: activa la primera coincidencia a partir de esta posición. */
  afterPos?: number;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    searchReplace: {
      setSearchTerm: (term: string) => ReturnType;
      setReplacement: (replacement: string) => ReturnType;
      setSearchCaseSensitive: (value: boolean) => ReturnType;
      goToNextMatch: () => ReturnType;
      goToPreviousMatch: () => ReturnType;
      replaceCurrentMatch: () => ReturnType;
      replaceAllMatches: () => ReturnType;
      clearSearch: () => ReturnType;
    };
  }
}

export const searchReplaceKey = new PluginKey<SearchReplaceState>('searchReplace');

const EMPTY_STATE: SearchReplaceState = {
  term: '',
  replacement: '',
  caseSensitive: false,
  matches: [],
  current: -1,
  decorations: DecorationSet.empty,
};

const escapeRegExp = (value: string) => value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/** Busca por bloque de texto para encontrar coincidencias aunque crucen marcas (negrita, enlaces…). */
function findMatches(doc: ProseMirrorNode, term: string, caseSensitive: boolean): SearchMatch[] {
  if (!term) return [];
  const regex = new RegExp(escapeRegExp(term), caseSensitive ? 'g' : 'gi');
  const matches: SearchMatch[] = [];

  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;

    let text = '';
    const offsets: number[] = [];
    node.forEach((child, offset) => {
      const start = pos + 1 + offset;
      if (child.isText) {
        for (let i = 0; i < child.nodeSize; i += 1) offsets.push(start + i);
        text += child.text ?? '';
      } else {
        offsets.push(start);
        text += '\n';
      }
    });

    for (const match of text.matchAll(regex)) {
      if (match.index === undefined || match[0].length === 0) continue;
      matches.push({
        from: offsets[match.index],
        to: offsets[match.index + match[0].length - 1] + 1,
      });
    }
    return false;
  });

  return matches;
}

function buildDecorations(doc: ProseMirrorNode, matches: SearchMatch[], current: number) {
  if (matches.length === 0) return DecorationSet.empty;
  return DecorationSet.create(
    doc,
    matches.map((match, index) =>
      Decoration.inline(match.from, match.to, {
        class: index === current ? 'search-match search-match-current' : 'search-match',
      }),
    ),
  );
}

const getState = (state: EditorState) => searchReplaceKey.getState(state) ?? EMPTY_STATE;

export const getSearchReplaceState = (editor: Editor): SearchReplaceState =>
  getState(editor.state);

const wrap = (index: number, length: number) => ((index % length) + length) % length;

export const SearchReplace = Extension.create({
  name: 'searchReplace',

  addProseMirrorPlugins() {
    return [
      new Plugin<SearchReplaceState>({
        key: searchReplaceKey,

        state: {
          init: () => EMPTY_STATE,

          apply(transaction, previous, _oldState, newState) {
            const meta = transaction.getMeta(searchReplaceKey) as SearchMeta | undefined;
            if (!meta && !transaction.docChanged) return previous;

            const term = meta?.term ?? previous.term;
            const caseSensitive = meta?.caseSensitive ?? previous.caseSensitive;
            const replacement = meta?.replacement ?? previous.replacement;

            const searchChanged = term !== previous.term || caseSensitive !== previous.caseSensitive;
            const needsRebuild =
              searchChanged || transaction.docChanged || meta?.current !== undefined;
            if (!needsRebuild) return { ...previous, replacement };

            const matches = findMatches(newState.doc, term, caseSensitive);
            let current = meta?.current ?? (searchChanged ? 0 : previous.current);
            if (meta?.afterPos !== undefined) {
              const afterPos = meta.afterPos;
              const next = matches.findIndex((match) => match.from >= afterPos);
              current = next === -1 ? 0 : next;
            }
            if (matches.length === 0) current = -1;
            else current = Math.min(Math.max(current, 0), matches.length - 1);

            return {
              term,
              replacement,
              caseSensitive,
              matches,
              current,
              decorations: buildDecorations(newState.doc, matches, current),
            };
          },
        },

        props: {
          decorations: (state) => getState(state).decorations,
        },
      }),
    ];
  },

  // Los comandos solo modifican `tr`; TipTap se encarga de despacharla.
  addCommands() {
    const withMeta = (meta: SearchMeta) =>
      ({ tr, dispatch }: CommandProps) => {
        if (dispatch) tr.setMeta(searchReplaceKey, meta);
        return true;
      };

    const goTo = (direction: 1 | -1) =>
      ({ state, tr, dispatch }: CommandProps) => {
        const { matches, current } = getState(state);
        if (matches.length === 0) return false;

        if (dispatch) {
          const next = wrap(current + direction, matches.length);
          const target = matches[next];
          tr.setMeta(searchReplaceKey, { current: next } satisfies SearchMeta)
            .setSelection(TextSelection.create(state.doc, target.from, target.to))
            .scrollIntoView();
        }
        return true;
      };

    return {
      setSearchTerm: (term: string) => withMeta({ term, current: 0 }),
      setReplacement: (replacement: string) => withMeta({ replacement }),
      setSearchCaseSensitive: (caseSensitive: boolean) => withMeta({ caseSensitive }),
      clearSearch: () => withMeta({ term: '', replacement: '' }),
      goToNextMatch: () => goTo(1),
      goToPreviousMatch: () => goTo(-1),

      replaceCurrentMatch:
        () =>
        ({ state, tr, dispatch, editor }: CommandProps) => {
          if (!editor.isEditable) return false;
          const { matches, current, replacement } = getState(state);
          const match = matches[current];
          if (!match) return false;
          if (dispatch) {
            tr.insertText(replacement, match.from, match.to).setMeta(searchReplaceKey, {
              afterPos: match.from + replacement.length,
            } satisfies SearchMeta);
          }
          return true;
        },

      replaceAllMatches:
        () =>
        ({ state, tr, dispatch, editor }: CommandProps) => {
          if (!editor.isEditable) return false;
          const { matches, replacement } = getState(state);
          if (matches.length === 0) return false;
          if (dispatch) {
            // De atrás hacia adelante para no invalidar las posiciones pendientes.
            for (const match of [...matches].reverse()) {
              tr.insertText(replacement, match.from, match.to);
            }
          }
          return true;
        },
    };
  },
});
