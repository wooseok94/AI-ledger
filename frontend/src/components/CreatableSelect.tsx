import { useState, type KeyboardEvent } from 'react';
import { Check, X } from 'lucide-react';

const ADD_NEW_SENTINEL = '__ADD_NEW_OPTION__';

interface CreatableSelectProps {
  value: string;
  options: string[];
  addLabel: string;
  placeholder: string;
  onChange: (value: string) => void;
  onAddOption: (newValue: string) => void;
}

export function CreatableSelect({
  value,
  options,
  addLabel,
  placeholder,
  onChange,
  onAddOption,
}: CreatableSelectProps) {
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState('');

  const mergedOptions =
    value && !options.includes(value) ? [value, ...options] : options;

  function commitAdd() {
    const trimmed = newText.trim();
    if (!trimmed) {
      setAdding(false);
      return;
    }
    onAddOption(trimmed);
    onChange(trimmed);
    setNewText('');
    setAdding(false);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitAdd();
    } else if (e.key === 'Escape') {
      setNewText('');
      setAdding(false);
    }
  }

  if (adding) {
    return (
      <div className="creatable-input-row">
        <input
          type="text"
          value={newText}
          maxLength={25}
          autoFocus
          placeholder={placeholder}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          className="mini-icon-btn confirm"
          onClick={commitAdd}
          aria-label="추가 확인"
          title="추가"
        >
          <Check size={14} />
        </button>
        <button
          type="button"
          className="mini-icon-btn"
          onClick={() => {
            setNewText('');
            setAdding(false);
          }}
          aria-label="추가 취소"
          title="취소"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <select
      value={value}
      onChange={(e) => {
        if (e.target.value === ADD_NEW_SENTINEL) {
          setAdding(true);
        } else {
          onChange(e.target.value);
        }
      }}
    >
      {mergedOptions.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
      <option value={ADD_NEW_SENTINEL}>+ {addLabel}</option>
    </select>
  );
}
