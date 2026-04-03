import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDebounce } from '../../hooks/useDebounce';
import { CommentItem } from './CommentItem';
import './Search.css';

interface Comment {
  postId: number;
  id: number;
  name: string;
  email: string;
  body: string;
}

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [allComments, setAllComments] = useState<Comment[]>([]);
  const [filteredComments, setFilteredComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const debouncedQuery = useDebounce(query, 300);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setQuery('');
      setFilteredComments([]);
      setActiveIndex(-1);
    }
  }, [isOpen]);

  // Fetch all comments once
  useEffect(() => {
    if (!isOpen) return;

    const fetchAll = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch('https://jsonplaceholder.typicode.com/comments');
        if (!response.ok) throw new Error('Failed to fetch comments');
        const data = await response.json();
        setAllComments(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAll();
  }, [isOpen]);

  // Client-side filtering
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setFilteredComments([]);
      setActiveIndex(-1);
      return;
    }

    const filtered = allComments.filter(comment =>
      comment.body.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
      comment.name.toLowerCase().includes(debouncedQuery.toLowerCase())
    );

    setFilteredComments(filtered);
    setActiveIndex(filtered.length > 0 ? 0 : -1);
  }, [debouncedQuery, allComments]);

  // Keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      if (filteredComments.length > 0) {
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % filteredComments.length);
      }
    } else if (e.key === 'ArrowUp') {
      if (filteredComments.length > 0) {
        e.preventDefault();
        setActiveIndex(prev => (prev - 1 + filteredComments.length) % filteredComments.length);
      }
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && filteredComments[activeIndex]) {
        console.log('Selected comment:', filteredComments[activeIndex]);
        alert(`Opened comment by ${filteredComments[activeIndex].email}`);
      }
    }
  }, [filteredComments, activeIndex, onClose]);

  // Scroll active item into view
  useEffect(() => {
    if (activeIndex >= 0 && resultsRef.current) {
      const activeEl = resultsRef.current.children[activeIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [activeIndex]);

  if (!isOpen) return null;

  return (
    <div className="search-overlay" onKeyDown={handleKeyDown} tabIndex={-1}>
      <div className="search-overlay__content" onClick={e => e.stopPropagation()}>
        <header className="search-overlay__header">
          <div className="search-overlay__input-wrapper">
            <span className="search-overlay__icon">🔍</span>
            <input
              ref={inputRef}
              className="search-overlay__input"
              type="text"
              placeholder="Search 500 comments..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button className="search-overlay__close-btn" onClick={onClose}>
            Esc
          </button>
        </header>

        <section className="search-overlay__results-info">
          {isLoading ? 'Loading 500 comments...' : 
           query && !isLoading ? `${filteredComments.length} results found` : 
           'JSONPlaceholder Search'}
        </section>

        <div className="search-overlay__results-list" ref={resultsRef}>
          {isLoading && (
            <div className="search-overlay__status">
              <span className="loader">⚡ Fetching live data...</span>
            </div>
          )}

          {error && (
            <div className="search-overlay__status search-overlay__status--error">
              ❌ {error}
            </div>
          )}

          {!isLoading && !error && query && filteredComments.length === 0 && (
            <div className="search-overlay__status">
              No comments matching "{query}"
            </div>
          )}

          {!isLoading && !error && !query && (
            <div className="search-overlay__status">
              Start typing to search across 500 comments.
            </div>
          )}

          {filteredComments.map((comment, index) => (
            <CommentItem
              key={comment.id}
              name={comment.name}
              email={comment.email}
              body={comment.body}
              highlight={debouncedQuery}
              isActive={index === activeIndex}
              onClick={() => setActiveIndex(index)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
