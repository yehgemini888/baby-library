import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

// --- 資料與型別 ---
type BookStatus = 'unread' | 'read';
interface Book { id: string; title: string; icon: string; status: BookStatus; readCount: number; decorationType?: string; isArchived?: boolean; }

const INITIAL_BOOKS: Book[] = [
  // 初始之島 (0-4)
  { id: '1', title: '好餓的毛毛蟲', icon: '🐛', status: 'unread', readCount: 0 },
  { id: '2', title: '小金魚逃走了', icon: '🐠', status: 'unread', readCount: 0 },
  { id: '3', title: '親愛的動物園', icon: '🦁', status: 'unread', readCount: 0 },
  { id: '4', title: '抱抱', icon: '🦍', status: 'unread', readCount: 0 },
  { id: '5', title: '月亮晚安', icon: '🌙', status: 'unread', readCount: 0 },
  // 森林之島 (5-9)
  { id: '6', title: '猜猜我有多愛你', icon: '🐰', status: 'unread', readCount: 0 },
  { id: '7', title: '野獸國', icon: '👹', status: 'unread', readCount: 0 },
  { id: '8', title: '鱷魚怕怕牙醫怕怕', icon: '🐊', status: 'unread', readCount: 0 },
  { id: '9', title: '包姆與凱羅', icon: '🐸', status: 'unread', readCount: 0 },
  { id: '10', title: '古利和古拉', icon: '🐭', status: 'unread', readCount: 0 },
  // 砂之島 (10-14)
  { id: '11', title: '小王子', icon: '🤴', status: 'unread', readCount: 0 },
  { id: '12', title: '沙漠奇兵', icon: '🦂', status: 'unread', readCount: 0 },
  { id: '13', title: '阿里巴巴', icon: '👳', status: 'unread', readCount: 0 },
  { id: '14', title: '金字塔之謎', icon: '🐫', status: 'unread', readCount: 0 },
  { id: '15', title: '一千零一夜', icon: '🕌', status: 'unread', readCount: 0 },
];

const BOOKS_PER_ISLAND = 5;

const ISLAND_CONFIG = [
  { name: '初始之島', bg: '#A2D2FF', land: '#AED581', icon: '⛺', rewards: ['🌳', '🌲', '🌷', '🌻', '🍄', '🪨'] },
  { name: '森林之島', bg: '#CDEAC0', land: '#81C784', icon: '🏡', rewards: ['🌲', '🌴', '🌿', '🪵', '🐿️', '🦌'] },
  { name: '砂之島', bg: '#FFEF9F', land: '#E6BE8A', icon: '🏜️', rewards: ['🌵', '🌴', '🦂', '🐫', '🏺', '🌞'] },
  { name: '冰雪之島', bg: '#B3E5FC', land: '#E1F5FE', icon: '🏰', rewards: ['☃️', '❄️', '🐧', '🐻‍❄️', '🧊', '🌲'] },
  { name: '夢幻之島', bg: '#CDB4DB', land: '#B39DDB', icon: '🏛️', rewards: ['🦄', '🌈', '💎', '🔮', '🧚', '🏰'] },
];

const VILLAGERS = ['🐶', '🐱', '🐰', '🦊', '🦉', '🐻'];
const EMOJI_OPTIONS = ['📘', '📙', '📗', '📕', '🦁', '🐯', '🐻', '🐰', '🚗', '🚂', '🚀', '⭐'];

const SLOT_POSITIONS = [
    { x: '15%', y: '30%' }, { x: '80%', y: '30%' },
    { x: '20%', y: '70%' }, { x: '75%', y: '70%' },
    { x: '50%', y: '80%' }
];

// --- 音效模組 (Simple Synth) ---
const playSound = (type: 'pop' | 'success' | 'click' | 'magic') => {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    
    if (type === 'pop') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.setValueAtTime(600, now + 0.1);
        osc.frequency.setValueAtTime(1000, now + 0.2); // Do-Mi-So
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
    } else if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
    } else if (type === 'magic') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.5);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
    }
};

// --- CSS ---
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700&display=swap');
  body { margin: 0; overflow: hidden; font-family: 'Nunito', sans-serif; background: #87CEEB; user-select: none; }

  @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  @keyframes pulse { 0% { transform: scale(1); } 50% { transform: scale(1.1); } 100% { transform: scale(1); } }
  @keyframes popIn { 0% { transform: scale(0); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
  @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  
  @keyframes dance { 0% { transform: rotate(0deg); } 25% { transform: rotate(-10deg) translateY(-10px); } 75% { transform: rotate(10deg) translateY(-10px); } 100% { transform: rotate(0deg); } }
  @keyframes hearts { 0% { opacity: 0; transform: translateY(0); } 50% { opacity: 1; } 100% { opacity: 0; transform: translateY(-50px); } }

  .floating { animation: float 4s ease-in-out infinite; }
  .btn-bounce:active { transform: scale(0.95); }
  
  .world-container { width: 100vw; height: 100vh; background: #81D4FA; overflow-y: auto; padding-bottom: 100px; scroll-behavior: smooth; }
  .map-island { width: 160px; height: 100px; background: white; border-radius: 50%; position: relative; cursor: pointer; transition: all 0.3s; box-shadow: 0 15px 0 rgba(0,0,0,0.1); display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .map-island.locked { filter: grayscale(100%); opacity: 0.7; cursor: not-allowed; }
  .map-island.active { transform: scale(1.1); box-shadow: 0 15px 0 rgba(0,0,0,0.2); border: 4px solid #FFD700; }
  .map-island.completed { border: 4px solid #AED581; }

  .choice-card {
    background: white; border: 4px solid #EEE; border-radius: 20px; padding: 20px;
    width: 140px; height: 180px; display: flex; flex-direction: column; align-items: center; justify-content: center;
    cursor: pointer; transition: all 0.2s;
  }
  .choice-card:hover { transform: translateY(-10px); border-color: #4ECDC4; box-shadow: 0 10px 20px rgba(78, 205, 196, 0.3); }

  .planting-spot {
    width: 60px; height: 60px; background: rgba(255, 255, 255, 0.5); border-radius: 50%;
    border: 4px dashed #FFF; display: flex; align-items: center; justify-content: center;
    cursor: pointer; animation: pulse 1s infinite;
  }
  .planting-spot:hover { background: rgba(255, 215, 0, 0.3); border-color: #FFD700; }

  .balloon-float { position: absolute; top: 110%; animation: up 10s linear infinite; cursor: pointer; display: flex; flex-direction: column; alignItems: center; }
  @keyframes up { 0% { top: 110%; transform: rotate(-5deg); } 50% { transform: rotate(5deg); } 100% { top: -20%; transform: rotate(-5deg); } }

  .modal-input {
    width: 100%; padding: 15px; font-size: 1.2rem; border-radius: 15px; border: 2px solid #ddd; outline: none; margin-bottom: 20px;
  }
  .modal-input:focus { border-color: #4ECDC4; }
  .emoji-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-bottom: 20px; }
  .emoji-btn { font-size: 1.5rem; padding: 5px; background: #f0f0f0; border-radius: 10px; border: none; cursor: pointer; }
  .emoji-btn.selected { background: #FFD700; transform: scale(1.1); }

  .tab-btn { flex: 1; padding: 15px; background: none; border: none; font-weight: bold; color: #888; cursor: pointer; border-bottom: 4px solid transparent; }
  .tab-btn.active { color: #5D4037; border-bottom-color: #5D4037; }
  .book-item { background: white; padding: 15px; borderRadius: 15px; display: flex; alignItems: center; gap: 15px; box-shadow: 0 2px 5px rgba(0,0,0,0.05); }
  .archive-btn { padding: 5px 10px; font-size: 0.8rem; background: #eee; border: none; border-radius: 5px; cursor: pointer; color: #666; }
`;

// --- 元件 ---
const WorldMap = ({ books, onSelectIsland, onOpenLib }: any) => {
  const completedBooksCount = books.filter((b: Book) => b.status === 'read' && b.decorationType).length;
  const unlockedLevelIndex = Math.floor(completedBooksCount / BOOKS_PER_ISLAND);

  useEffect(() => {
    const el = document.getElementById(`island-${unlockedLevelIndex}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [unlockedLevelIndex]);

  return (
    <div className="world-container">
      <header style={{ padding: '20px', textAlign: 'center', position: 'sticky', top: 0, zIndex: 100, background: 'rgba(129, 212, 250, 0.9)', backdropFilter: 'blur(5px)' }}>
          <h1 style={{ fontFamily: 'Fredoka One', color: 'white', textShadow: '0 3px #0288D1', margin: 0, fontSize: '2rem' }}>小小書島冒險</h1>
          <div style={{ background: 'white', display: 'inline-block', padding: '5px 15px', borderRadius: '20px', marginTop: '10px', color: '#0288D1', fontWeight: 'bold' }}>
             總進度: {completedBooksCount} 本書
          </div>
      </header>

      <div style={{ maxWidth: '500px', margin: '0 auto', padding: '50px 0', display: 'flex', flexDirection: 'column-reverse', gap: '80px', alignItems: 'center' }}>
          {ISLAND_CONFIG.map((theme, i) => {
              const isLocked = i > unlockedLevelIndex;
              const isCurrent = i === unlockedLevelIndex;
              const isCompleted = i < unlockedLevelIndex;
              const islandBooks = books.slice(i * BOOKS_PER_ISLAND, (i + 1) * BOOKS_PER_ISLAND);
              const progress = islandBooks.filter((b: any) => b.status === 'read' && b.decorationType).length;

              return (
                  <div 
                      key={i} id={`island-${i}`}
                      className={`map-island ${isLocked ? 'locked' : isCompleted ? 'completed' : 'active floating'}`}
                      style={{ background: isLocked ? '#DDD' : theme.land }}
                      onClick={() => { if(!isLocked) { playSound('click'); onSelectIsland(i); } }}
                  >
                      <div style={{ fontSize: '3rem' }}>{isLocked ? '🔒' : theme.icon}</div>
                      <div style={{ marginTop: '5px', fontWeight: 'bold', color: isLocked ? '#888' : '#5D4037' }}>{theme.name}</div>
                      {!isLocked && (
                          <div style={{ display: 'flex', gap: '2px', marginTop: '5px' }}>
                              {Array.from({ length: BOOKS_PER_ISLAND }).map((_, idx) => (
                                  <div key={idx} style={{ width: '8px', height: '8px', borderRadius: '50%', background: idx < progress ? '#FFD700' : 'rgba(0,0,0,0.2)' }} />
                              ))}
                          </div>
                      )}
                      {isCompleted && <div style={{ position: 'absolute', top: -10, right: -10, fontSize: '2rem', animation: 'bounce 2s infinite' }}>🚩</div>}
                      {isCurrent && !isLocked && progress < BOOKS_PER_ISLAND && (
                          <div style={{ position: 'absolute', top: -40, background: 'white', padding: '5px 10px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 'bold', color: '#FF6B6B', border: '2px solid #FF6B6B', whiteSpace: 'nowrap', animation: 'bounce 1s infinite' }}>
                              點我進入！
                          </div>
                      )}
                  </div>
              );
          })}
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: '4px', background: 'rgba(255,255,255,0.5)', zIndex: -1, borderLeft: '4px dashed white' }} />
      </div>
      <div onClick={() => { playSound('click'); onOpenLib(); }} className="btn-bounce" style={{ position: 'fixed', bottom: 30, left: 30, background: 'white', padding: '10px 20px', borderRadius: '50px', border: '3px solid #FFD700', fontWeight: 'bold', color: '#5D4037', cursor: 'pointer', boxShadow: '0 4px #CCC' }}>🎒 背包</div>
    </div>
  );
};

const IslandView = ({ index, books, onBack, plantingBook, onPlantComplete, onOpenBalloon, onOpenAdd, isPartyMode }: any) => {

  const theme = ISLAND_CONFIG[index];

  const islandBooks = books.slice(index * BOOKS_PER_ISLAND, (index + 1) * BOOKS_PER_ISLAND);

  const plantedBooks = islandBooks.filter((b: any) => b.status === 'read' && b.decorationType);

  const villager = VILLAGERS[index % VILLAGERS.length];

  

  const isPlantingMode = !!plantingBook;

  const isFull = islandBooks.length === BOOKS_PER_ISLAND && plantedBooks.length === BOOKS_PER_ISLAND;

  const hasAvailableBooks = islandBooks.some((b: any) => b.status === 'unread' && !b.isArchived);

  

  // 檢查庫存 (Active Books)

  const activeBooksCount = islandBooks.filter((b: any) => !b.isArchived).length;

  const isStockEnough = activeBooksCount >= BOOKS_PER_ISLAND;

  

  const targetSlot = isPlantingMode ? SLOT_POSITIONS[plantedBooks.length] : null;



  // 自動播放派對音效

  useEffect(() => {

      if (isPartyMode) playSound('success');

  }, [isPartyMode]);



  return (

    <div style={{ position: 'fixed', inset: 0, background: theme.bg, zIndex: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>

      

      {isPartyMode && (

          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 50 }}>

              <div style={{ position: 'absolute', top: '20%', left: '20%', fontSize: '3rem', animation: 'hearts 1s infinite' }}>❤️</div>

              <div style={{ position: 'absolute', top: '30%', right: '25%', fontSize: '3rem', animation: 'hearts 1.2s infinite' }}>🎵</div>

              <div style={{ position: 'absolute', top: '50%', left: '10%', fontSize: '3rem', animation: 'hearts 1.5s infinite' }}>✨</div>

          </div>

      )}



      <div style={{ position: 'absolute', top: 20, left: 20, right: 20, display: 'flex', justifyContent: 'space-between', zIndex: 100 }}>

         <button onClick={() => { playSound('click'); onBack(); }} style={{ background: 'none', border: 'none', fontSize: '2rem', cursor: 'pointer' }}>🔙</button>

         <div style={{ background: 'rgba(255,255,255,0.8)', padding: '5px 15px', borderRadius: '20px', fontWeight: 'bold' }}>{theme.name}</div>

         <div style={{ width: 40 }} />

      </div>



      <div className="floating" style={{ width: '90vw', maxWidth: '500px', aspectRatio: '16/10', position: 'relative' }}>

         <div className="chat-bubble" style={{ position: 'absolute', top: '-15%', left: '50%', transform: 'translateX(-50%)', background: 'white', padding: '10px 20px', borderRadius: '20px', border: '4px solid #8B4513', zIndex: 50, whiteSpace: 'nowrap' }}>

             {isPartyMode ? "好好聽的故事！再一次！" : isPlantingMode ? "點擊發光的地方種下它！" : isFull ? "這座島太完美了！" : !isStockEnough ? `庫存不足！還差 ${BOOKS_PER_ISLAND - activeBooksCount} 本` : !hasAvailableBooks ? "全部讀完囉！請放新書" : "快去找氣球來建設這裡！"}

         </div>



         <svg viewBox="0 0 500 300" style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.2))' }}>

            <path d="M 50 150 Q 250 50 450 150 Q 450 200 250 260 Q 50 200 50 150" fill={theme.land} stroke="white" strokeWidth="6" />

         </svg>



         <div style={{ position: 'absolute', inset: 0 }}>

             <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)', fontSize: '5rem', zIndex: 10 }}>{theme.icon}</div>

             <div style={{ 

                 position: 'absolute', top: '50%', left: '50%', transform: 'translateX(-50%)', 

                 fontSize: '3rem', zIndex: 30, 

                 animation: isPartyMode ? 'dance 0.5s infinite' : 'bounce 2s infinite' 

             }}>

                 {villager}

             </div>



             {plantedBooks.map((b: any, i: number) => (

                 <div key={b.id} style={{ position: 'absolute', left: SLOT_POSITIONS[i].x, top: SLOT_POSITIONS[i].y, fontSize: '3rem', transform: 'translate(-50%, -50%)', animation: 'popIn 0.5s', zIndex: 20 }}>

                     {b.decorationType}

                 </div>

             ))}



             {isPlantingMode && targetSlot && (

                 <div className="planting-spot" style={{ position: 'absolute', left: targetSlot.x, top: targetSlot.y, transform: 'translate(-50%, -50%)', zIndex: 100 }} onClick={() => { playSound('magic'); onPlantComplete(); }}>

                     <span style={{ fontSize: '2rem', opacity: 0.5 }}>🌱</span>

                 </div>

             )}

         </div>

      </div>



      {!isPlantingMode && !isFull && (

          isStockEnough ? (

              hasAvailableBooks ? (

                <div onClick={() => { playSound('click'); onOpenBalloon(); }} className="btn-bounce" style={{ position: 'absolute', bottom: 50, background: '#FF6B6B', padding: '15px 40px', borderRadius: '50px', border: '4px solid white', fontSize: '1.5rem', fontWeight: 'bold', color: 'white', cursor: 'pointer', boxShadow: '0 6px 10px rgba(0,0,0,0.2)' }}>

                    🎈 找氣球

                </div>

              ) : (

                <div onClick={() => { playSound('click'); onOpenAdd(); }} className="btn-bounce" style={{ position: 'absolute', bottom: 50, background: '#4CAF50', padding: '15px 40px', borderRadius: '50px', border: '4px solid white', fontSize: '1.5rem', fontWeight: 'bold', color: 'white', cursor: 'pointer', boxShadow: '0 6px 10px rgba(0,0,0,0.2)' }}>

                    ➕ 放入新書

                </div>

              )

          ) : (

              <div onClick={() => { playSound('click'); onOpenAdd(); }} className="btn-bounce" style={{ position: 'absolute', bottom: 50, background: '#FF9800', padding: '15px 40px', borderRadius: '50px', border: '4px solid white', fontSize: '1.2rem', fontWeight: 'bold', color: 'white', cursor: 'pointer', boxShadow: '0 6px 10px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

                  <span>⚠️ 書本不足</span>

                  <span style={{ fontSize: '0.9rem' }}>目前 {activeBooksCount}/5 本</span>

              </div>

          )

      )}

    </div>

  );

};

const QuickAddModal = ({ onClose, onAdd, currentCount, targetCount }: any) => {
    const [title, setTitle] = useState('');
    const [icon, setIcon] = useState(EMOJI_OPTIONS[0]);
    // 顯示還差幾本
    const remaining = targetCount ? Math.max(0, targetCount - currentCount) : 0;

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: 'white', padding: '30px', borderRadius: '20px', width: '90%', maxWidth: '400px', animation: 'popIn 0.3s' }}>
                <h2 style={{ textAlign: 'center', color: '#5D4037', fontFamily: 'Fredoka One' }}>
                    {targetCount ? `還差 ${remaining} 本書` : '放入新寶藏'}
                </h2>
                <input className="modal-input" placeholder="輸入書名..." value={title} onChange={e => setTitle(e.target.value)} autoFocus />
                <div className="emoji-grid">
                    {EMOJI_OPTIONS.map(emo => (
                        <button key={emo} className={`emoji-btn ${icon === emo ? 'selected' : ''}`} onClick={() => { playSound('click'); setIcon(emo); }}>{emo}</button>
                    ))}
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={onClose} style={{ flex: 1, padding: '15px', borderRadius: '15px', border: 'none', background: '#DDD', fontWeight: 'bold', cursor: 'pointer' }}>
                        {remaining > 0 ? '稍後再補' : '完成'}
                    </button>
                    <button 
                        onClick={() => { 
                            if(title) { 
                                playSound('success'); 
                                onAdd(title, icon); 
                                setTitle(''); // 清空，方便連續輸入
                            } 
                        }} 
                        style={{ flex: 1, padding: '15px', borderRadius: '15px', border: 'none', background: '#4CAF50', color: 'white', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                        {remaining > 1 ? '加入並繼續' : '加入'}
                    </button>
                </div>
            </div>
        </div>
    );
};

const RewardSelector = ({ islandIndex, onSelect }: any) => {
  const theme = ISLAND_CONFIG[islandIndex];
  const [options] = useState(() => {
      const pool = [...theme.rewards].sort(() => 0.5 - Math.random());
      return pool.slice(0, 2);
  });

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
       <h2 style={{ color: 'white', fontFamily: 'Fredoka One', fontSize: '2rem', marginBottom: '30px' }}>你想種什麼？</h2>
       <div style={{ display: 'flex', gap: '20px' }}>
           {options.map((opt, i) => (
               <div key={i} className="choice-card" onClick={() => { playSound('success'); onSelect(opt); }}>
                   <div style={{ fontSize: '5rem' }}>{opt}</div>
               </div>
           ))}
       </div>
    </div>
  );
};

const LibraryView = ({ books, onBack, onAdd, onToggleArchive, onDelete }: any) => {
    const [tab, setTab] = useState<'active' | 'history'>('active');
    const displayBooks = books.filter((b: Book) => {
        if (tab === 'active') return !b.isArchived;
        return b.isArchived;
    });

    return (
         <div style={{ position: 'fixed', inset: 0, background: '#FDF6E3', zIndex: 1000, padding: '20px', display: 'flex', flexDirection: 'column' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                 <button onClick={() => { playSound('click'); onBack(); }} style={{ fontSize: '2rem', border: 'none', background: 'none', cursor: 'pointer' }}>🔙</button>
                 <h1 style={{ color: '#8B4513', fontFamily: 'Fredoka One', margin: 0 }}>📖 藏書背包</h1>
                 <div style={{ width: 40 }} />
             </div>
             <div style={{ display: 'flex', borderBottom: '2px solid #ddd', marginBottom: '20px' }}>
                 <button className={`tab-btn ${tab === 'active' ? 'active' : ''}`} onClick={() => { playSound('click'); setTab('active'); }}>🎒 現有藏書 ({books.filter((b:any) => !b.isArchived).length})</button>
                 <button className={`tab-btn ${tab === 'history' ? 'active' : ''}`} onClick={() => { playSound('click'); setTab('history'); }}>📦 歷史紀錄 ({books.filter((b:any) => b.isArchived).length})</button>
             </div>
             {tab === 'active' && (
                 <button onClick={() => { playSound('click'); onAdd(); }} style={{ width: '100%', padding: '15px', marginBottom: '20px', background: '#4CAF50', color: 'white', borderRadius: '15px', border: 'none', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px #2E7D32' }}>+ 新增書籍寶藏</button>
             )}
             <div style={{ flex: 1, overflowY: 'auto', paddingRight: '5px', display: 'flex', flexDirection: 'column', gap: '10px', paddingBottom: '40px' }}>
                 {displayBooks.map((b: Book) => (
                    <div key={b.id} className="book-item" style={{ background: 'white', padding: '15px', borderRadius: '15px', display: 'flex', alignItems: 'center', gap: '15px', opacity: b.status === 'read' ? 1 : 0.7 }}>
                        <div style={{ fontSize: '2.5rem' }}>{b.icon}</div>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', color: '#5D4037' }}>{b.title}</div>
                            <div style={{ fontSize: '0.8rem', color: '#888' }}>{b.status === 'read' ? `已閱讀 ${b.readCount} 次` : '尚未開始探險'}</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            <button className="archive-btn" onClick={(e) => { e.stopPropagation(); onToggleArchive(b.id); playSound('click'); }}>{tab === 'active' ? '📦 歸還' : '🔄 借回'}</button>
                            <button className="archive-btn" style={{ color: '#FF6B6B', background: '#FFF0F0' }} onClick={(e) => { e.stopPropagation(); if(confirm('確定要刪除這本書嗎？')) { onDelete(b.id); playSound('click'); } }}>🗑️</button>
                        </div>
                    </div>
                 ))}
             </div>
         </div>
    );
};

function App() {
  const [view, setView] = useState<'map' | 'island' | 'balloon' | 'reward' | 'lib'>('map');
  const [activeIsland, setActiveIsland] = useState(0);
  const [books, setBooks] = useState<Book[]>(() => {
    try { return JSON.parse(localStorage.getItem('island-books-v6') || '[]'); } catch { return INITIAL_BOOKS; }
  });
  
  const [tempBook, setTempBook] = useState<Book | null>(null);
  const [plantingBook, setPlantingBook] = useState<Book | null>(null);
  const [selectedDecoration, setSelectedDecoration] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isPartyMode, setIsPartyMode] = useState(false);
  
  // 背景音樂狀態
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    localStorage.setItem('island-books-v6', JSON.stringify(books));
  }, [books]);

  // BGM 控制
  const toggleBgm = () => {
      if (!bgmRef.current) {
          bgmRef.current = new Audio('https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3'); 
          bgmRef.current.loop = true;
          bgmRef.current.volume = 0.3;
      }
      if (bgmPlaying) {
          bgmRef.current.pause();
      } else {
          bgmRef.current.play().catch(e => console.log("Audio play failed", e));
      }
      setBgmPlaying(!bgmPlaying);
  };

  const handleBalloonPick = () => {
      playSound('pop');
      const islandBooks = books.slice(activeIsland * BOOKS_PER_ISLAND, (activeIsland + 1) * BOOKS_PER_ISLAND);
      const candidates = islandBooks.filter(b => !b.isArchived).map(b => ({ book: b, weight: b.status === 'read' ? Math.max(10, 100 - b.readCount * 20) : 100 }));
      const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0);
      
      if (totalWeight === 0) { alert("這裡沒有書了！"); return; }

      let random = Math.random() * totalWeight;
      let selected = candidates[0].book;
      for (const item of candidates) {
          random -= item.weight;
          if (random <= 0) { selected = item.book; break; }
      }
      setTempBook(selected);
  };

  const handleReadConfirm = () => {
      playSound('success');
      if (tempBook) {
          const newBooks = books.map(b => b.id === tempBook.id ? { ...b, status: 'read' as BookStatus, readCount: b.readCount + 1 } : b);
          setBooks(newBooks);
          if (tempBook.decorationType) {
              setTempBook(null);
              setView('island');
              setIsPartyMode(true);
              confetti({ particleCount: 300, spread: 360, startVelocity: 30, scalar: 1.2 });
              setTimeout(() => setIsPartyMode(false), 5000);
              return;
          }
          const bookIndex = books.findIndex(b => b.id === tempBook.id);
          setPlantingBook(newBooks[bookIndex] as Book);
          setTempBook(null);
          setView('reward'); 
      }
  };

  const handleRewardSelect = (deco: string) => {
      setSelectedDecoration(deco);
      setView('island'); 
  };

  const handlePlantComplete = () => {
      if (plantingBook && selectedDecoration) {
          const newBooks = books.map(b => b.id === plantingBook.id ? { ...b, decorationType: selectedDecoration } : b);
          setBooks(newBooks);
          confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 } });
          const islandIdx = Math.floor(books.findIndex(b => b.id === plantingBook.id) / BOOKS_PER_ISLAND);
          const islandBooks = newBooks.slice(islandIdx * BOOKS_PER_ISLAND, (islandIdx + 1) * BOOKS_PER_ISLAND);
          const isIslandFull = islandBooks.every((b: any) => b.decorationType);
          setPlantingBook(null);
          setSelectedDecoration(null);
          if (isIslandFull) { setTimeout(() => { alert("🎉 恭喜！這座島嶼建設完成了！前往下一座島吧！"); setView('map'); }, 2000); }
      }
  };

  const handleAddBook = (title: string, icon: string) => {
    setBooks([...books, { id: Date.now().toString(), title, icon, status: 'unread', readCount: 0 }]);
    // 移除自動關閉
  };

  const handleToggleArchive = (id: string) => { setBooks(books.map(b => b.id === id ? { ...b, isArchived: !b.isArchived } : b)); };
  const handleDeleteBook = (id: string) => { setBooks(books.filter(b => b.id !== id)); };

  // 計算當前島嶼庫存
  const currentIslandBooks = books.slice(activeIsland * BOOKS_PER_ISLAND, (activeIsland + 1) * BOOKS_PER_ISLAND);
  const activeBooksInIsland = currentIslandBooks.filter(b => !b.isArchived).length;

  return (
    <>
      <style>{styles}</style>
      
      {/* 音樂開關 (極右上角) */}
      <div onClick={toggleBgm} style={{ 
          position: 'fixed', top: 20, right: 20, zIndex: 9999, 
          background: 'rgba(255,255,255,0.8)', padding: '10px', borderRadius: '50%', 
          boxShadow: '0 2px 5px rgba(0,0,0,0.1)', cursor: 'pointer', fontSize: '1.2rem',
          width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
          {bgmPlaying ? '🔊' : '🔇'}
      </div>

      {view === 'map' && <WorldMap books={books} onSelectIsland={(i: number) => { playSound('click'); setActiveIsland(i); setView('island'); }} onOpenLib={() => setView('lib')} />}
      
      {view === 'island' && (
         <IslandView 
            index={activeIsland} books={books} onBack={() => { playSound('click'); setView('map'); }} 
            plantingBook={plantingBook} onPlantComplete={handlePlantComplete} 
            onOpenBalloon={() => { playSound('click'); setView('balloon'); }} 
            onOpenAdd={() => { playSound('click'); setShowAddModal(true); }} isPartyMode={isPartyMode}
         />
      )}
      
      {view === 'balloon' && (
         <div className="page-container" style={{ position: 'fixed', inset: 0, background: '#81D4FA', zIndex: 500 }}>
             <button onClick={() => { playSound('click'); setView('island'); }} style={{ position: 'absolute', top: 20, left: 20, fontSize: '2rem', background: 'none', border: 'none' }}>🔙</button>
             <div style={{ textAlign: 'center', paddingTop: '15vh', color: 'white' }}><h1>選一個禮物！</h1></div>
             {Array.from({ length: 5 }).map((_, i) => (
                 <div key={i} className="balloon-float" style={{ left: `${15 + i * 18}%`, animationDelay: `-${i * 2}s` }} 
                      onClick={handleBalloonPick}>
                     <div style={{ fontSize: '4rem' }}>🎈</div>
                     <div style={{ fontSize: '3rem' }}>🎁</div>
                 </div>
             ))}
         </div>
      )}

      {view === 'reward' && <RewardSelector islandIndex={activeIsland} onSelect={handleRewardSelect} />}
      
      {view === 'lib' && <LibraryView books={books} onBack={() => { playSound('click'); setView('map'); }} onAdd={() => { playSound('click'); setShowAddModal(true); }} onToggleArchive={handleToggleArchive} onDelete={handleDeleteBook} />}

      {tempBook && (
         <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 600 }}>
             <div style={{ background: 'white', padding: 40, borderRadius: 30, textAlign: 'center' }}>
                 <div style={{ fontSize: '6rem' }}>{tempBook.icon}</div>
                 <h1>{tempBook.title}</h1>
                 <button className="btn-bounce" onClick={handleReadConfirm} style={{ background: '#4CAF50', color: 'white', padding: '15px 30px', borderRadius: 50, fontSize: '1.5rem', border: 'none' }}>我們讀完了！</button>
             </div>
         </div>
      )}

      {showAddModal && (
          <QuickAddModal 
            onClose={() => setShowAddModal(false)} 
            onAdd={handleAddBook} 
            currentCount={activeBooksInIsland} 
            targetCount={BOOKS_PER_ISLAND}
          />
      )}
    </>
  );
}

export default App;