
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Song, RepeatMode } from './types';
import { SONGS } from './constants';
import { PlayerControls } from './components/PlayerControls';
import { ProgressBar } from './components/ProgressBar';
import { VolumeControl } from './components/VolumeControl';
import { Playlist } from './components/Playlist';
import { SongInfoModal } from './components/SongInfoModal';
import { getSongInfo } from './services/geminiService';

const App: React.FC = () => {
  const [songs] = useState<Song[]>(SONGS);
  const [currentSongIndex, setCurrentSongIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.5);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(RepeatMode.NONE);
  const [isShuffled, setIsShuffled] = useState<boolean>(false);
  const [shuffledIndices, setShuffledIndices] = useState<number[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [songInfo, setSongInfo] = useState('');
  const [isLoadingInfo, setIsLoadingInfo] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);

  const currentSong = songs[currentSongIndex];

  const handleNextSong = useCallback(() => {
    if (isShuffled) {
      const currentIndexInShuffled = shuffledIndices.indexOf(currentSongIndex);
      const nextIndexInShuffled = (currentIndexInShuffled + 1) % shuffledIndices.length;
      setCurrentSongIndex(shuffledIndices[nextIndexInShuffled]);
    } else {
      setCurrentSongIndex((prevIndex) => (prevIndex + 1) % songs.length);
    }
  }, [isShuffled, shuffledIndices, currentSongIndex, songs.length]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setProgress(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration);
    const onEnded = () => {
      if (repeatMode === RepeatMode.ONE) {
        audio.currentTime = 0;
        audio.play();
      } else if (repeatMode === RepeatMode.ALL || (isShuffled && currentSongIndex !== shuffledIndices[shuffledIndices.length -1]) || (!isShuffled && currentSongIndex !== songs.length - 1)) {
        handleNextSong();
      } else {
        setIsPlaying(false);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    
    audio.volume = volume;

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, [volume, repeatMode, handleNextSong, songs.length, currentSongIndex, isShuffled, shuffledIndices]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => console.error("Error playing audio:", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentSongIndex]);
  
  const handlePlayPause = () => setIsPlaying(!isPlaying);

  const handlePrevSong = () => {
    if (isShuffled) {
      const currentIndexInShuffled = shuffledIndices.indexOf(currentSongIndex);
      const prevIndexInShuffled = (currentIndexInShuffled - 1 + shuffledIndices.length) % shuffledIndices.length;
      setCurrentSongIndex(shuffledIndices[prevIndexInShuffled]);
    } else {
      setCurrentSongIndex((prevIndex) => (prevIndex - 1 + songs.length) % songs.length);
    }
  };
  
  const handleSongSelect = (songId: number) => {
    const songIndex = songs.findIndex(s => s.id === songId);
    if(songIndex !== -1) {
      setCurrentSongIndex(songIndex);
      setIsPlaying(true);
    }
  };

  const handleSeek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };
  
  const handleToggleShuffle = () => {
    const newIsShuffled = !isShuffled;
    setIsShuffled(newIsShuffled);
    if (newIsShuffled) {
      const indices = songs.map((_, i) => i);
      // Fisher-Yates shuffle
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      setShuffledIndices(indices);
    }
  };
  
  const handleToggleRepeat = () => {
    setRepeatMode(prev => {
      if (prev === RepeatMode.NONE) return RepeatMode.ALL;
      if (prev === RepeatMode.ALL) return RepeatMode.ONE;
      return RepeatMode.NONE;
    });
  };

  const handleGetSongInfo = async () => {
    setIsModalOpen(true);
    setIsLoadingInfo(true);
    const info = await getSongInfo(currentSong.title, currentSong.artist);
    setSongInfo(info);
    setIsLoadingInfo(false);
  };
  

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white flex flex-col items-center p-4 sm:p-8 font-sans">
      <audio ref={audioRef} src={currentSong.audioUrl} preload="metadata" />
      
      <div className="w-full max-w-md mx-auto">
        <div className="bg-gray-800/50 backdrop-blur-md rounded-2xl shadow-2xl p-6 space-y-6">
          <img 
            src={currentSong.albumArtUrl} 
            alt="Album Art" 
            className="w-full h-auto aspect-square rounded-xl shadow-lg transition-all duration-500"
            key={currentSong.id}
           />

          <div>
            <h1 className="text-2xl font-bold text-center">{currentSong.title}</h1>
            <p className="text-center text-gray-400 text-lg">{currentSong.artist}</p>
          </div>

          <ProgressBar progress={progress} duration={duration} onSeek={handleSeek} />
          
          <PlayerControls
            isPlaying={isPlaying}
            onPlayPause={handlePlayPause}
            onNext={handleNextSong}
            onPrev={handlePrevSong}
            onShuffle={handleToggleShuffle}
            isShuffled={isShuffled}
            onRepeat={handleToggleRepeat}
            repeatMode={repeatMode}
          />
          
          <div className="flex items-center justify-between pt-4">
              <div className="w-2/3">
                 <VolumeControl volume={volume} onVolumeChange={handleVolumeChange} />
              </div>
             <button
                onClick={handleGetSongInfo}
                className="flex items-center space-x-2 text-sm bg-gray-700/50 hover:bg-gray-700 text-emerald-400 font-semibold py-2 px-4 rounded-full transition-colors duration-200"
                title="Get Song Info"
             >
                <i className="fa-solid fa-info-circle"></i>
                <span>Song Info</span>
             </button>
          </div>
        </div>

        <div className="mt-8">
          <Playlist 
            songs={songs} 
            currentSongId={currentSong.id} 
            onSongSelect={handleSongSelect}
            isPlaying={isPlaying}
          />
        </div>
      </div>
      
      <SongInfoModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        songInfo={songInfo} 
        isLoading={isLoadingInfo}
      />
    </div>
  );
};

export default App;
