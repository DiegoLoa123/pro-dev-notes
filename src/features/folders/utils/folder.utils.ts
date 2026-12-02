import type { Folder } from '../domain/Folder';

export function getFolderPath(
  folder: Folder,
  folderMap: ReadonlyMap<string, Folder>,
): string {
  const segments: string[] = [];
  const visited = new Set<string>();
  let current: Folder | undefined = folder;

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    segments.push(current.name);

    current = current.parentId
      ? folderMap.get(current.parentId)
      : undefined;
  }

  return segments.reverse().join(' / ');
}