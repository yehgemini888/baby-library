import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';

// --- 資料與型別 ---
type BookStatus = 'unread' | 'read';
interface Book { id: string; title: string; icon: string; status: BookStatus; readCount: number; }

const INITIAL_BOOKS: Book[] = [
  { id: '1', title: '好餓的毛毛蟲', icon: '🐛', status: 'unread', readCount: 0 },
  { id: '2', title: '小金魚逃走了', icon: '🐠', status: 'unread', readCount: 0 },
  { id: '3', title: '親愛的動物園', icon: '🦁', status: 'unread', readCount: 0 },
  { id: '4', title: '抱抱', icon: '🦍', status: 'unread', readCount: 0 },
  { id: '5', title: '月亮晚安', icon: '🌙', status: 'unread', readCount: 0 },
];

const BOOKS_PER_ISLAND = 5; 
const ISLAND_THEMES = [
  { name: '初始之島', bg: '#A2D2FF', land: '#AED581', icon: '⛺' },
  { name: '森林之島', bg: '#CDEAC0', land: '#81C784', icon: '🏡' },
  { name: '砂之島', bg: '#FFEF9F', land: '#E6BE8A', icon: '🏜️' },
  { name: '冰雪之島', bg: '#B3E5FC', land: '#E1F5FE', icon: '🏰' },
  { name: '夢幻之島', bg: '#CDB4DB', land: '#B39DDB', icon: '🏛️' },
];

const DECORATIONS = ['🌳', '🌷', '🌻', '🍄', '🪨', '🪵', '🌿', '🌵', '🌾', '🦋', '🐝', '🐿️'];

// --- 全域 CSS ---
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700&display=swap');
  body { margin: 0; overflow: hidden; font-family: 'Nunito', sans-serif; background: #87CEEB; user-select: none; }

  /* 地圖背景與捲動 */
  .world-container {
    width: 100vw; height: 100vh;
    background: #81D4FA;
    overflow-y: auto;
    overflow-x: hidden;
    padding-bottom: 100px;
    scroll-behavior: smooth;
  }
  .world-path {
    width: 100%; max-width: 500px; margin: 0 auto;
    position: relative; padding: 50px 0;
    display: flex; flex-direction: column-reverse; /* 新島在上面 */
    align-items: center; gap: 80px;
  }

  /* 島嶼樣式 */
  .map-island {
    width: 160px; height: 100px;
    background: white; border-radius: 50%;
    position: relative; cursor: pointer;
    transition: all 0.3s;
    box-shadow: 0 15px 0 rgba(0,0,0,0.1);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
  }
  .map-island.locked {
    filter: grayscale(100%) brightness(0.8);
    opacity: 0.7; cursor: not-allowed;
  }
  .map-island.active { transform: scale(1.1); box-shadow: 0 15px 0 rgba(0,0,0,0.2); }
  .map-island:active:not(.locked) { transform: translateY(10px) scale(1.05); box-shadow: 0 5px 0 rgba(0,0,0,0.2); }

  /* 島嶼陰影 (漂浮感) */
  .island-shadow {
    position: absolute; bottom: -30px; width: 120px; height: 20px;
    background: rgba(0,0,0,0.1); border-radius: 50%; z-index: -1;
  }

  /* 連結路徑 */
  .path-line {
    position: absolute; width: 6px; background: rgba(255,255,255,0.4);
    z-index: 0; transform-origin: top center;
  }

  /* 動畫 */
  @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  .floating { animation: float 4s ease-in-out infinite; }

  @keyframes pop { 0% { transform: scale(0); } 100% { transform: scale(1); } }

  /* 氣球動畫 (修復) */
  .balloon-float { 
    position: absolute; top: 110%; 
    animation: up 10s linear infinite; 
    cursor: pointer; 
    display: flex; flex-direction: column; alignItems: center;
  }
  @keyframes up { 
    0% { top: 110%; transform: rotate(-5deg); } 
    50% { transform: rotate(5deg); }
    100% { top: -20%; transform: rotate(-5deg); } 
  }

  /* 氣球按鈕 */
  .balloon-btn {
    position: fixed; bottom: 30px; right: 30px;
    width: 80px; height: 80px; background: #FF6B6B;
    border-radius: 50%; border: 4px solid white;
    box-shadow: 0 6px 15px rgba(255, 107, 107, 0.4);
    display: flex; align-items: center; justify-content: center;
    font-size: 2.5rem; cursor: pointer; z-index: 1000;
    transition: all 0.2s;
  }
  .balloon-btn:active { transform: scale(0.9) translateY(5px); }
  
  /* 細部頁面樣式 */
  .page-container {
    position: fixed; inset: 0; background: white; z-index: 2000;
    display: flex; flex-direction: column; animation: slideUp 0.4s ease-out;
  }
  @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }

  .chat-bubble {
    background: white; border: 3px solid #8B4513; border-radius: 15px;
    padding: 10px 20px; font-weight: bold; color: #8B4513; position: relative;
    box-shadow: 0 4px 0 rgba(0,0,0,0.1);
  }
  .chat-bubble::after {
    content: ''; position: absolute; bottom: -12px; left: 20px;
    border-width: 12px 12px 0 0; border-style: solid; border-color: #8B4513 transparent;
  }
`;

// --- 元件：島嶼內部詳情 ---
const IslandDetail = ({ index, books, onBack }: any) => {
  const theme = ISLAND_THEMES[index % ISLAND_THEMES.length];
  const islandBooks = books.slice(index * BOOKS_PER_ISLAND, (index + 1) * BOOKS_PER_ISLAND);
  const readBooks = islandBooks.filter((b: any) => b.status === 'read');

  return (
    <div className="page-container" style={{ background: theme.bg }}>
      <div style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button onClick={onBack} style={{ fontSize: '2rem', background: 'none', border: 'none', cursor: 'pointer' }}>🔙</button>
        <h2 style={{ fontFamily: 'Fredoka One', color: '#5D4037', margin: 0 }}>{theme.name}</h2>
        <div style={{ width: 40 }} />
      </div>

      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {/* 對話框 */}
        <div style={{ position: 'absolute', top: '10%', zIndex: 100 }}>
            <div className="chat-bubble">
                {readBooks.length === 0 ? "這裡還是空空的，快去抽卡讀書吧！" : `這座島已經收集了 ${readBooks.length} 個故事！`}
            </div>
        </div>

        {/* 漂浮的大島嶼 (平面風) */}
        <div className="floating" style={{ width: '320px', height: '320px', position: 'relative' }}>
            {/* 島嶼陰影 */}
            <div style={{ position: 'absolute', bottom: -20, left: '10%', width: '80%', height: '30px', background: 'rgba(0,0,0,0.1)', borderRadius: '50%' }} />
            {/* 島嶼陸地 */}
            <div style={{ 
                width: '100%', height: '100%', background: theme.land, borderRadius: '40% 60% 50% 50% / 60% 50% 60% 40%',
                border: '6px solid white', boxShadow: 'inset 0 -10px 0 rgba(0,0,0,0.05)'
            }}>
                {/* 中心建築 */}
                <div style={{ position: 'absolute', top: '25%', left: '50%', transform: 'translateX(-50%)', fontSize: '6rem' }}>
                    {theme.icon}
                </div>
                {/* 裝飾物 (固定位置槽) */}
                {readBooks.map((b: any, i: number) => {
                    const pos = [
                        { x: '15%', y: '25%' }, { x: '75%', y: '25%' },
                        { x: '20%', y: '65%' }, { x: '70%', y: '65%' },
                        { x: '45%', y: '75%' }
                    ][i];
                    return (
                        <div key={b.id} style={{ position: 'absolute', left: pos.x, top: pos.y, fontSize: '3.5rem', transform: 'scale(1)', animation: 'pop 0.5s forwards' }}>
                            {DECORATIONS[i % DECORATIONS.length]}
                        </div>
                    );
                })}
            </div>
        </div>
      </div>
    </div>
  );
};

// --- 元件：氣球選書 (動畫修復版) ---
const BalloonGame = ({ books, onPick, onBack }: any) => {
  const candidates = books.filter((b: Book) => b.status === 'unread');
  const pool = candidates.length > 0 ? candidates : books;

  return (
    <div className="page-container" style={{ background: '#81D4FA' }}>
      <button onClick={onBack} style={{ position: 'absolute', top: 20, left: 20, fontSize: '2rem', background: 'none', border: 'none', cursor: 'pointer', zIndex: 100 }}>🔙</button>
      <div style={{ textAlign: 'center', paddingTop: '15vh', color: 'white', textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
        <h2 style={{ fontSize: '2.5rem', fontFamily: 'Fredoka One' }}>點一個驚喜禮物！</h2>
      </div>

      {Array.from({ length: 6 }).map((_, i) => { // 增加氣球到 6 顆
        const book = pool[Math.floor(Math.random() * pool.length)];
        const color = ['#FF8A65', '#4DB6AC', '#FFD54F', '#9575CD', '#4DD0E1', '#F06292'][i % 6];
        return (
          <div key={i} className="balloon-float" style={{ left: `${10 + i * 15}%`, animationDelay: `-${i * 1.5}s`, animationDuration: `${8 + i % 3}s` }} onClick={() => onPick(book)}>
             <div style={{ width: '80px', height: '100px', background: color, borderRadius: '50% 50% 50% 50% / 40% 40% 60% 60%', border: '3px solid white', position: 'relative' }}>
                <div style={{ position: 'absolute', top: '15%', right: '15%', width: '15px', height: '25px', background: 'rgba(255,255,255,0.4)', borderRadius: '50%', transform: 'rotate(45deg)' }} />
                <div style={{ position: 'absolute', bottom: '-40px', left: '50%', width: '2px', height: '40px', background: '#FFF' }} />
             </div>
             <div style={{ fontSize: '3rem', marginTop: '40px' }}>🎁</div>
          </div>
        );
      })}
    </div>
  );
};

// --- 主應用程式 ---
function App() {
  const [view, setView] = useState<'map' | 'island' | 'balloon' | 'lib'>('map');
  const [activeIslandIndex, setActiveIslandIndex] = useState(0);
  const [books, setBooks] = useState<Book[]>(() => {
    try { return JSON.parse(localStorage.getItem('island-books') || '') || INITIAL_BOOKS; } catch { return INITIAL_BOOKS; }
  });
  const [revealedBook, setRevealedBook] = useState<Book | null>(null);

  useEffect(() => {
    localStorage.setItem('island-books', JSON.stringify(books));
  }, [books]);

  const readCount = books.filter(b => b.status === 'read').length;
  const unlockedIslandCount = Math.floor(readCount / BOOKS_PER_ISLAND) + 1;

  const handleComplete = () => {
    if (revealedBook) {
      setBooks(books.map(b => b.id === revealedBook.id ? { ...b, status: 'read', readCount: b.readCount + 1 } : b));
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
      setRevealedBook(null);
      setView('map');
    }
  };

  const handleAddBook = (title: string, icon: string) => {
    setBooks([...books, { id: Date.now().toString(), title, icon, status: 'unread', readCount: 0 }]);
  };

  return (
    <>
      <style>{styles}</style>
      
      {/* 1. 世界地圖 (首頁) */}
      <div className="world-container">
        <header style={{ padding: '20px', textAlign: 'center' }}>
            <h1 style={{ fontFamily: 'Fredoka One', color: 'white', textShadow: '0 4px #0288D1', margin: 0, fontSize: '2.5rem' }}>小小書島冒險</h1>
            <p style={{ color: 'white', fontWeight: 'bold' }}>解鎖度: {readCount} 故事 / {unlockedIslandCount} 島嶼</p>
        </header>

        <div className="world-path">
            {ISLAND_THEMES.map((theme, i) => {
                const isLocked = i >= unlockedIslandCount;
                const isActive = i === unlockedIslandCount - 1;
                const islandReadCount = books.slice(i * BOOKS_PER_ISLAND, (i + 1) * BOOKS_PER_ISLAND).filter(b => b.status === 'read').length;

                return (
                    <div 
                        key={i} 
                        className={`map-island ${isLocked ? 'locked' : ''} ${isActive ? 'active floating' : ''}`}
                        style={{ background: isLocked ? '#DDD' : theme.land, border: isLocked ? '4px solid #AAA' : '4px solid white' }}
                        onClick={() => { if(!isLocked) { setActiveIslandIndex(i); setView('island'); } }}
                    >
                        <div style={{ fontSize: '2.5rem' }}>{isLocked ? '🔒' : theme.icon}</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 'bold', color: isLocked ? '#888' : '#5D4037' }}>{theme.name}</div>
                        {!isLocked && <div style={{ fontSize: '0.7rem' }}>{islandReadCount}/{BOOKS_PER_ISLAND}</div>}
                        <div className="island-shadow" />
                    </div>
                );
            })}
        </div>

        {/* 氣球選書按鈕 */}
        <div className="balloon-btn" onClick={() => setView('balloon')}>🎈</div>
        
        {/* 背包按鈕 (地圖左下) */}
        <div 
            onClick={() => setView('lib')}
            style={{ position: 'fixed', bottom: 30, left: 30, background: 'white', border: '3px solid #F57F17', borderRadius: '50px', padding: '10px 20px', fontWeight: 'bold', color: '#5D4037', cursor: 'pointer', zIndex: 1000, boxShadow: '0 4px #DDD' }}
        >
            🎒 背包
        </div>
      </div>

      {/* 2. 島嶼詳情頁面 */}
      {view === 'island' && (
        <IslandDetail 
            index={activeIslandIndex} 
            books={books} 
            onBack={() => setView('map')} 
        />
      )}

      {/* 3. 氣球遊戲頁面 */}
      {view === 'balloon' && (
        <BalloonGame 
            books={books} 
            onPick={setRevealedBook} 
            onBack={() => setView('map')} 
        />
      )}

      {/* 4. 背包圖鑑頁面 */}
      {view === 'lib' && (
        <div className="page-container" style={{ background: '#FDF6E3', overflowY: 'auto', padding: '20px' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
               <button onClick={() => setView('map')} style={{ fontSize: '2rem', border: 'none', background: 'none' }}>🔙</button>
               <h1 style={{ color: '#8B4513', fontFamily: 'Fredoka One' }}>📖 我的背包</h1>
               <div style={{ width: 40 }} />
           </div>
           
           <div style={{ background: '#FFF3E0', padding: '15px', borderRadius: '15px', marginBottom: '20px', display: 'flex', gap: '10px' }}>
                <input id="newBookInput" placeholder="放入新寶藏..." style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '2px solid #ccc' }} />
                <button onClick={() => { 
                    const input = document.getElementById('newBookInput') as HTMLInputElement;
                    if(input.value) { handleAddBook(input.value, '📘'); input.value = ''; }
                }} style={{ background: '#4ECDC4', color: 'white', border: 'none', borderRadius: '10px', padding: '0 20px', fontWeight: 'bold' }}>+</button>
           </div>

           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '15px' }}>
              {books.map(b => (
                <div key={b.id} style={{ background: 'white', padding: '15px', borderRadius: '15px', border: b.status === 'read' ? '4px solid #FFD700' : '2px solid #EEE', textAlign: 'center' }}>
                  <div style={{ fontSize: '3rem' }}>{b.icon}</div>
                  <div style={{ fontWeight: 'bold', color: '#555' }}>{b.title}</div>
                  {b.status === 'read' && <div style={{ color: '#FBC02D', fontSize: '0.8rem', fontWeight: 'bold' }}>已解鎖</div>}
                </div>
              ))}
           </div>
        </div>
      )}

      {/* 獲得書籍彈窗 */}
      {revealedBook && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 5000 }}>
          <div style={{ background: 'white', padding: '40px', borderRadius: '30px', textAlign: 'center', border: '8px solid #FFD700', maxWidth: '300px', animation: 'slideUp 0.3s' }}>
            <div style={{ fontSize: '6rem' }}>{revealedBook.icon}</div>
            <h1 style={{ margin: '10px 0', fontFamily: 'Fredoka One' }}>{revealedBook.title}</h1>
            <button onClick={handleComplete} style={{ background: '#4CAF50', color: 'white', border: 'none', borderRadius: '50px', padding: '15px 30px', fontSize: '1.2rem', fontWeight: 'bold', width: '100%', cursor: 'pointer', boxShadow: '0 6px #2E7D32' }}>
              挑戰成功！✨
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
