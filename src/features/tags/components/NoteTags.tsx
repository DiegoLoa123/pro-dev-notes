import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Hash, Plus, Tag as TagIcon, X } from 'lucide-react';

import { Popover } from '../../../shared/UI/Popover';
import type { Tag } from '../domain/Tag';
import { tagService } from '../services/tag.service';

interface NoteTagsProps {
  noteId: string;
  tags: Tag[];
}

const notifyError = (error: unknown, fallback: string) => {
  console.error(error);
  window.alert(error instanceof Error ? error.message : fallback);
};

export function NoteTags({ noteId, tags }: Readonly<NoteTagsProps>) {
  const noteTags = useLiveQuery(() => tagService.getTagsByNote(noteId), [noteId], []);
  const [newTagName, setNewTagName] = useState('');

  const selectedIds = new Set(noteTags.map((tag) => tag.id));

  const toggleTag = async (tag: Tag, checked: boolean) => {
    try {
      if (checked) await tagService.addTagToNote(noteId, tag.id);
      else await tagService.removeTagFromNote(noteId, tag.id);
    } catch (error) {
      notifyError(error, 'No se pudo modificar el tag.');
    }
  };

  const createAndAttach = async (event: FormEvent) => {
    event.preventDefault();
    const name = newTagName.trim();
    if (!name) return;

    try {
      const created = await tagService.createTag(name);
      await tagService.addTagToNote(noteId, created.id);
      setNewTagName('');
    } catch (error) {
      notifyError(error, 'No se pudo crear el tag.');
    }
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1" role="group" aria-label="Etiquetas de la nota">
      <Popover
        panelWidth={240}
        trigger={({ open, toggle }) => (
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={toggle}
            className="
              group inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs
              font-medium text-(--text-secondary) hover:text-(--color-focus) border-2
              border-dotted hover:border-solid focus-visible:border-solid border-(--border-strong)
              hover:border-(--color-focus) focus-visible:border-(--color-focus) outline-none
            "
          >
            <TagIcon size={13} aria-hidden="true" className='group-hover:fill-current'/>
            {noteTags.length === 0 ? 'Añadir etiqueta' : 'Etiquetas'}
          </button>
        )}
      >
        {() => (
          <div role="dialog" aria-label="Gestionar etiquetas">
            {tags.length === 0 ? (
              <p className="px-2 py-1.5 text-sm text-(--text-muted)">Todavía no hay etiquetas.</p>
            ) : (
              <ul className="max-h-56 overflow-y-auto">
                {tags.map((tag) => {
                  const checked = selectedIds.has(tag.id);
                  return (
                    <li key={tag.id}>
                      <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-(--surface-hover) sm:py-1.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => { void toggleTag(tag, e.target.checked); }}
                          className="sr-only peer"
                        />
                        <span className="grid size-4 shrink-0 place-items-center rounded border border-(--border-strong) text-(--btn-1-text) peer-checked:border-(--btn-1-bg) peer-checked:bg-(--btn-1-bg) peer-focus-visible:outline-2 peer-focus-visible:outline-(--color-focus)">
                          {checked && <Check size={12} aria-hidden="true" />}
                        </span>
                        <Hash size={13} aria-hidden="true" className="shrink-0 text-(--text-muted)" />
                        <span className="truncate">{tag.name}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            <form onSubmit={(event) => { void createAndAttach(event); }} className="mt-1 flex items-center gap-1 border-t border-(--border-default) pt-1.5">
              <input
                value={newTagName}
                onChange={(event) => setNewTagName(event.target.value)}
                placeholder="Nueva etiqueta"
                aria-label="Nombre de la nueva etiqueta"
                className="min-w-0 flex-1 rounded-md border border-(--input-border) px-2 py-1.5 text-sm text-(--input-text) focus:border-(--color-focus)"
              />
              <button
                type="submit"
                aria-label="Crear etiqueta"
                disabled={!newTagName.trim()}
                className="grid size-8 shrink-0 place-items-center rounded-md bg-(--btn-1-bg) text-(--btn-1-text) hover:bg-(--btn-1-hover)"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </form>
          </div>
        )}
      </Popover>
      
      {noteTags.map((tag) => (
        <Link
          key={tag.id}
          to='#'
          aria-label={`Quitar etiqueta ${tag.name}`}
          className="
            inline-flex max-w-full items-center gap-0.5 rounded-md bg-(--item-selected-bg)
            py-0.5 pr-0 pl-1.5 text-xs font-medium text-(--item-selected-text) outline-none
            border-2 border-(--btn-4-bg) hover:border-(--color-focus) focus-visible:border-(--color-focus)
          "
        >
          <span className="truncate">#{tag.name}</span>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              void toggleTag(tag, false);
            }}
            className="grid size-5 rounded-full place-items-center hover:bg-black/20 focus-visible:bg-black/20 outline-none"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </Link>
      ))}
    </div>
  );
}
