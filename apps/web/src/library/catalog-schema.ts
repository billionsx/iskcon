/** Общий необязательный атрибут обеих полок: личность, О КОТОРОЙ книга.
 * Это канонический slug её страницы, не автор (by) и не признак доступности.
 * Если связь не подтверждена, поле отсутствует. Архивные ID и адрес книги не меняются.
 */
export interface CatalogSubject {
  subjectSlug?: string;
}

export interface CatalogWaiting extends CatalogSubject {
  title: Record<"en" | "ru", string>;
  year?: string;
  life?: boolean;
}

/** Передаём только явно записанную связь; по автору или названию не угадываем. */
export function subjectField(row: CatalogSubject): CatalogSubject {
  return row.subjectSlug ? { subjectSlug: row.subjectSlug } : {};
}
