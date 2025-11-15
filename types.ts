
export interface Song {
  id: number;
  title: string;
  artist: string;
  albumArtUrl: string;
  audioUrl: string;
}

export enum RepeatMode {
  NONE = 'NONE',
  ONE = 'ONE',
  ALL = 'ALL',
}
