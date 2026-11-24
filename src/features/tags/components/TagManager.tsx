import { Link } from 'react-router-dom';
import { ArrowUpRight, Tags, Plus } from 'lucide-react';
import type { Tag } from '../domain/Tag';
import { tagService } from '../services/tag.service';

interface TagManagerProps {
  tags: Tag[];
  selectedTagId: string | null;
  onSelectTag: (tagId: string | null) => void;
}

export function TagManager({
  tags,
  selectedTagId,
  onSelectTag
}: Readonly<TagManagerProps>) {
  const runAction = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      console.error(error);

      window.alert(
        error instanceof Error
          ? error.message : 'Ocurrió un error.',
      );
    }
  };

  const handleCreate = () => {
    const name = window.prompt('Nombre del tag');
    if (!name) return;

    void runAction(
      async () => {
        await tagService.createTag(name);
      },
    );
  };

  return (
    <section className="bg-(--surface-bg) rounded-md shadow-sm shadow-(color:--shadow-1)">
      <div className="flex items-center gap-1.5 p-1">
        <Link
          to="#"
          className='group flex flex-1 items-center gap-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)'
        >
          <span className="bg-(--btn-2-bg) grid size-9 place-items-center rounded-md text-(--item-selected-text)" aria-hidden="true">
            <Tags size={18} />
          </span>
          <div>
            <span className="flex items-center gap-1 text-sm font-semibold text-(--text-primary) group-hover:text-(--color-focus)">
              Etiquetas ({tags.length}) <ArrowUpRight size={13} aria-hidden="true" className="opacity-60" />
            </span>
            <span className="block truncate text-[11px] text-(--text-muted)">Explorar etiquetas</span>
          </div>
        </Link>
        
        <button
          type="button"
          onClick={handleCreate}
          title="crear"
          aria-label="crear"
          className="grid size-7 shrink-0 place-items-center rounded-md bg-(--btn-1-bg) text-(--btn-1-text) hover:bg-(--btn-1-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)"
        >
          <Plus size={18} />
        </button>
      </div>

      <hr className='border-(--shadow-1)'/>
      {/* <span
        onClick={handleCreate}
        className="cursor-pointer rounded-md border p-1 text-sm border-red-700 bg-pink-100 text-red-800"
      >
        + New Tag
      </span> */}
      <div className="flex flex-wrap gap-1 p-1">
        {tags.map((tag) => {
          const selected = selectedTagId === tag.id;
          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelectTag(selected ? null : tag.id)}
              className={[
                'cursor-pointer rounded-md border px-1 text-sm border-violet-500 hover:bg-(--btn-4-hover) hover:text-white',
                selected ? 'bg-(--btn-4-hover) text-white' : 'bg-violet-100 text-violet-700',
              ].join(' ')}
            >
              #{tag.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}