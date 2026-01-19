import { Book } from '../types';

const STORAGE_KEY = 'baby-library-books';

// Initial data
const INITIAL_BOOKS: Book[] = [
  { id: '1', title: '好餓的毛毛蟲', icon: '🐛', status: 'unread', readCount: 0 },
  { id: '2', title: '小金魚逃走了', icon: '🐠', status: 'read', readCount: 3, lastReadDate: new Date().toISOString() },
  { id: '3', title: '親愛的動物園', icon: '🦁', status: 'unread', readCount: 0 },
  { id: '4', title: '抱抱', icon: '🦍', status: 'unread', readCount: 0 },
  { id: '5', title: '月亮晚安', icon: '🌙', status: 'read', readCount: 1, lastReadDate: new Date().toISOString() },
];

export const getBooks = async (): Promise<Book[]> => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_BOOKS));
      return INITIAL_BOOKS;
    }
    // 這裡是最容易崩潰的地方：如果 JSON 格式錯誤
    return JSON.parse(data);
  } catch (error) {
    console.error("Data corrupted, resetting...", error);
    // 如果出錯，強制重設資料，救回 App
    localStorage.removeItem(STORAGE_KEY);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_BOOKS));
    return INITIAL_BOOKS;
  }
};

export const addBook = async (title: string, icon: string): Promise<Book> => {
  const books = await getBooks();
  const newBook: Book = {
    id: Date.now().toString(),
    title,
    icon,
    status: 'unread',
    readCount: 0,
  };
  const updatedBooks = [...books, newBook];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBooks));
  return newBook;
};

export const markBookAsRead = async (bookId: string): Promise<Book[]> => {
  const books = await getBooks();
  const updatedBooks = books.map(book => {
    if (book.id === bookId) {
      return {
        ...book,
        status: 'read' as const,
        readCount: (book.readCount || 0) + 1,
        lastReadDate: new Date().toISOString(),
      };
    }
    return book;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBooks));
  return updatedBooks;
};

export const resetBookStatus = async (bookId: string): Promise<Book[]> => {
    const books = await getBooks();
    const updatedBooks = books.map(book => {
      if (book.id === bookId) {
        return {
          ...book,
          status: 'unread' as const,
        };
      }
      return book;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBooks));
    return updatedBooks;
  };

export const GOOGLE_SCRIPT_URL = '';