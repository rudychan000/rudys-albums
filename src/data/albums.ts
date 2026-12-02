import type { Album } from '../types/album';
import rawAlbums from './albums.json';

export const albums: Album[] = rawAlbums as Album[];
