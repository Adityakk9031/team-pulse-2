import React from 'react';
import './Search.css';

interface CommentItemProps {
  name: string;
  email: string;
  body: string;
  highlight: string;
  isActive: boolean;
  onClick: () => void;
}

export const CommentItem: React.FC<CommentItemProps> = ({
  name,
  email,
  body,
  highlight,
  isActive,
  onClick,
}) => {
  const renderHighlightedText = (text: string, query: string) => {
    if (!query.trim()) return text;

    const parts = text.split(new RegExp(`(${query})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark key={i} className="search-highlight">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  return (
    <div
      className={`search-result-item ${isActive ? 'search-result-item--active' : ''}`}
      onClick={onClick}
    >
      <div className="search-result-item__header">
        <h4 className="search-result-item__name">{name}</h4>
        <span className="search-result-item__email">{email}</span>
      </div>
      <p className="search-result-item__body">
        {renderHighlightedText(body, highlight)}
      </p>
    </div>
  );
};
