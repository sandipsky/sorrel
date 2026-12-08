/** Joins class names, skipping falsy ones: cx('btn', size === 'sm' && 'sm', className). */
export const cx = (...names: (string | false | null | undefined | 0)[]) => names.filter(Boolean).join(' ');
