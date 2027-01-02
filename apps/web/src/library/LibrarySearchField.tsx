/** Библиотечный opt-in адаптер общей строки сайта. Прежний ui/ios SearchField неизменен. */
import { useRef, type KeyboardEvent } from "react";
import { tx } from "../i18n";
type Props = {
  value: string; onChange: (v: string) => void; placeholder: string;
  inputRef?: (el: HTMLInputElement | null) => void; onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  onClear?: () => void; autoFocus?: boolean; inputLabel?: string; clearLabel?: string;
};
export function LibrarySearchField({value,onChange,placeholder,inputRef,onKeyDown,onClear,autoFocus,inputLabel,clearLabel}:Props){
  return <div className="md-search-field lib-search-field">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/></svg>
    <input type="search" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
      ref={inputRef} value={value} onChange={e=>onChange(e.target.value)} onKeyDown={onKeyDown}
      placeholder={placeholder} aria-label={inputLabel??placeholder} autoFocus={autoFocus}/>
    {onClear && <button type="button" className="md-search-clear" aria-label={clearLabel??tx("Очистить")} hidden={!value} onClick={onClear}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"><path d="M6 6l12 12M18 6L6 18"/></svg>
    </button>}
  </div>;
}
export function LibraryHubSearch({value,onChange,placeholder,ariaLabel,onSubmit}:{value:string;onChange:(v:string)=>void;placeholder:string;ariaLabel?:string;onSubmit?:()=>void}){
  const ref=useRef<HTMLInputElement|null>(null);
  return <div role="search" className="lib-hub-search-field">
    <LibrarySearchField value={value} onChange={onChange} placeholder={placeholder} inputLabel={ariaLabel}
      inputRef={el=>{ref.current=el;}} onClear={()=>{onChange("");ref.current?.focus();}}
      onKeyDown={e=>{if(e.key==="Escape")onChange("");else if(e.key==="Enter"){e.currentTarget.blur();onSubmit?.();}}}/>
  </div>;
}
