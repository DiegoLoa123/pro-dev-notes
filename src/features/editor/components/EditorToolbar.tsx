import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Check, Code, Ellipsis, Eraser,
  Heading, Heading1, Heading2, Heading3, Highlighter, Italic, Link2, List, ListOrdered,
  Minus, Palette, Pilcrow, Quote, Redo2, RemoveFormatting, Search, SquareCode,
  Strikethrough, Underline, Undo2,
} from 'lucide-react';

import { Popover } from '../../../shared/UI/Popover';
import { HIGHLIGHT_COLORS, TEXT_COLORS } from '../constants/palette';
import type { PaletteColor } from '../constants/palette';
import {
  ToolbarButton, ToolbarMenuItem, ToolbarMenuTrigger, ToolbarSeparator,
} from './ToolbarPrimitives';

interface EditorToolbarProps {
  editor: Editor;
  searchOpen: boolean;
  onToggleSearch: () => void;
}

function ColorSwatches({
  colors, current, onPick, onClear, clearLabel,
}: Readonly<{
  colors: PaletteColor[];
  current: string | undefined;
  onPick: (color: string) => void;
  onClear: () => void;
  clearLabel: string;
}>) {
  return (
    <div role="menu">
      <div className="grid grid-cols-5 gap-1.5 p-1.5">
        {colors.map((color) => {
          const selected = current?.toLowerCase() === color.value;
          return (
            <button
              key={color.value}
              type="button"
              role="menuitem"
              title={color.label}
              aria-label={color.label}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(color.value)}
              style={{ backgroundColor: color.value }}
              className="grid size-8 place-items-center rounded-full border border-black/10 text-black/70 hover:scale-110 focus-visible:outline-2 focus-visible:outline-(--color-focus) sm:size-7"
            >
              {selected && <Check size={14} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <ToolbarMenuItem icon={Eraser} label={clearLabel} disabled={!current} onClick={onClear} />
    </div>
  );
}

export function EditorToolbar({ editor, searchOpen, onToggleSearch }: Readonly<EditorToolbarProps>) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      underline: current.isActive('underline'),
      strike: current.isActive('strike'),
      code: current.isActive('code'),
      codeBlock: current.isActive('codeBlock'),
      h1: current.isActive('heading', { level: 1 }),
      h2: current.isActive('heading', { level: 2 }),
      h3: current.isActive('heading', { level: 3 }),
      bulletList: current.isActive('bulletList'),
      orderedList: current.isActive('orderedList'),
      blockquote: current.isActive('blockquote'),
      alignLeft: current.isActive({ textAlign: 'left' }),
      alignCenter: current.isActive({ textAlign: 'center' }),
      alignRight: current.isActive({ textAlign: 'right' }),
      alignJustify: current.isActive({ textAlign: 'justify' }),
      textColor: current.getAttributes('textStyle').color as string | undefined,
      highlightColor: current.getAttributes('highlight').color as string | undefined,
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });

  const run = () => editor.chain().focus();
  const isHeading = state.h1 || state.h2 || state.h3;

  // No usamos unsetAllMarks: eliminaría también los enlaces internos (noteLink).
  const clearFormatting = () =>
    run()
      .clearNodes()
      .unsetBold().unsetItalic().unsetUnderline().unsetStrike().unsetCode()
      .unsetColor().unsetHighlight().unsetTextAlign()
      .run();

  return (
    <div
      role="toolbar"
      aria-label="Formato de texto"
      className="bg-(--sidebar-bg) flex flex-wrap items-center gap-0.5"
    >
      <ToolbarButton icon={Undo2} label="Deshacer" shortcut="Ctrl+Z" disabled={!state.canUndo} onClick={() => run().undo().run()} />
      <ToolbarButton icon={Redo2} label="Rehacer" shortcut="Ctrl+Y" disabled={!state.canRedo} onClick={() => run().redo().run()} />

      <ToolbarSeparator />

      <Popover
        panelWidth={176}
        trigger={({ open, toggle }) => (
          <ToolbarMenuTrigger icon={Heading} label="Estilo de párrafo" active={isHeading} open={open} onClick={toggle} />
        )}
      >
        {(close) => (
          <div role="menu">
            <ToolbarMenuItem icon={Pilcrow} label="Párrafo" active={!isHeading} onClick={() => { run().setParagraph().run(); close(); }} />
            <ToolbarMenuItem icon={Heading1} label="Título 1" active={state.h1} onClick={() => { run().toggleHeading({ level: 1 }).run(); close(); }} />
            <ToolbarMenuItem icon={Heading2} label="Título 2" active={state.h2} onClick={() => { run().toggleHeading({ level: 2 }).run(); close(); }} />
            <ToolbarMenuItem icon={Heading3} label="Título 3" active={state.h3} onClick={() => { run().toggleHeading({ level: 3 }).run(); close(); }} />
          </div>
        )}
      </Popover>

      <ToolbarSeparator />

      <ToolbarButton icon={Bold} label="Negrita" shortcut="Ctrl+B" active={state.bold} onClick={() => run().toggleBold().run()} />
      <ToolbarButton icon={Italic} label="Cursiva" shortcut="Ctrl+I" active={state.italic} onClick={() => run().toggleItalic().run()} />
      <ToolbarButton icon={Underline} label="Subrayado" shortcut="Ctrl+U" active={state.underline} onClick={() => run().toggleUnderline().run()} />
      <ToolbarButton icon={Strikethrough} label="Tachado" active={state.strike} onClick={() => run().toggleStrike().run()} />

      <ToolbarSeparator />

      <Popover
        panelWidth={192}
        trigger={({ open, toggle }) => (
          <ToolbarMenuTrigger icon={Palette} label="Color de texto" active={Boolean(state.textColor)} open={open} onClick={toggle} indicatorColor={state.textColor} />
        )}
      >
        {(close) => (
          <ColorSwatches
            colors={TEXT_COLORS}
            current={state.textColor}
            clearLabel="Quitar color"
            onPick={(color) => { run().setColor(color).run(); close(); }}
            onClear={() => { run().unsetColor().run(); close(); }}
          />
        )}
      </Popover>

      <Popover
        panelWidth={192}
        trigger={({ open, toggle }) => (
          <ToolbarMenuTrigger icon={Highlighter} label="Resaltado" active={Boolean(state.highlightColor)} open={open} onClick={toggle} indicatorColor={state.highlightColor} />
        )}
      >
        {(close) => (
          <ColorSwatches
            colors={HIGHLIGHT_COLORS}
            current={state.highlightColor}
            clearLabel="Quitar resaltado"
            onPick={(color) => { run().setHighlight({ color }).run(); close(); }}
            onClear={() => { run().unsetHighlight().run(); close(); }}
          />
        )}
      </Popover>

      <ToolbarSeparator />

      <ToolbarButton icon={List} label="Lista con viñetas" active={state.bulletList} onClick={() => run().toggleBulletList().run()} />
      <ToolbarButton icon={ListOrdered} label="Lista numerada" active={state.orderedList} onClick={() => run().toggleOrderedList().run()} />
      <ToolbarButton icon={Quote} label="Cita" active={state.blockquote} onClick={() => run().toggleBlockquote().run()} />

      <Popover
        panelWidth={208}
        trigger={({ open, toggle }) => (
          <ToolbarMenuTrigger
            icon={Ellipsis}
            label="Más opciones"
            active={state.code || state.codeBlock}
            open={open}
            onClick={toggle}
          />
        )}
      >
        {(close) => (
          <div role="menu">
            <ToolbarMenuItem icon={Code} label="Código en línea" active={state.code} onClick={() => { run().toggleCode().run(); close(); }} />
            <ToolbarMenuItem icon={SquareCode} label="Bloque de código" active={state.codeBlock} onClick={() => { run().toggleCodeBlock().run(); close(); }} />
            <ToolbarMenuItem icon={Minus} label="Separador de escena" onClick={() => { run().setHorizontalRule().run(); close(); }} />
            <hr className="my-1 border-(--border-default)" />
            <ToolbarMenuItem icon={AlignLeft} label="Alinear a la izquierda" active={state.alignLeft} onClick={() => { run().setTextAlign('left').run(); close(); }} />
            <ToolbarMenuItem icon={AlignCenter} label="Centrar" active={state.alignCenter} onClick={() => { run().setTextAlign('center').run(); close(); }} />
            <ToolbarMenuItem icon={AlignRight} label="Alinear a la derecha" active={state.alignRight} onClick={() => { run().setTextAlign('right').run(); close(); }} />
            <ToolbarMenuItem icon={AlignJustify} label="Justificar" active={state.alignJustify} onClick={() => { run().setTextAlign('justify').run(); close(); }} />
            <hr className="my-1 border-(--border-default)" />
            <ToolbarMenuItem icon={RemoveFormatting} label="Limpiar formato" onClick={() => { clearFormatting(); close(); }} />
          </div>
        )}
      </Popover>

      <ToolbarSeparator />

      <ToolbarButton icon={Link2} label="Enlazar nota ([[ o @)" onClick={() => run().insertContent('[[').run()} />
      <ToolbarButton icon={Search} label="Buscar y reemplazar" shortcut="Ctrl+F" active={searchOpen} onClick={onToggleSearch} />
    </div>
  );
}
