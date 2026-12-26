import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './button';

/**
 * Modal built on the native <dialog> element: focus trapping, Esc to close and
 * inert background come from the browser.
 */
export function Dialog({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    className,
}: {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    footer?: ReactNode;
    className?: string;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal?.();
        if (!open && dialog.open) dialog.close?.();
    }, [open]);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onCancel={(e) => {
                e.preventDefault();
                onClose();
            }}
            onClick={(e) => {
                if (e.target === ref.current) onClose();
            }}
            aria-labelledby={titleId}
            className={cn(
                'm-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-surface p-0 text-fg shadow-xl backdrop:bg-black/40',
                className,
            )}
        >
            {open && (
                <div className="animate-fade-in">
                    <div className="card-head flex items-start justify-between gap-4 px-5 py-4">
                        <div>
                            <h2 id={titleId} className="text-lg font-bold">
                                {title}
                            </h2>
                            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
                        </div>
                        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Đóng">
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                    {children && <div className="px-5 py-4">{children}</div>}
                    {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">{footer}</div>}
                </div>
            )}
        </dialog>
    );
}

export function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = 'Xác nhận',
    danger,
    loading,
}: {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: ReactNode;
    description?: ReactNode;
    confirmLabel?: string;
    danger?: boolean;
    loading?: boolean;
}) {
    return (
        <Dialog
            open={open}
            onClose={onClose}
            title={title}
            description={description}
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>
                        Hủy
                    </Button>
                    <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
                        {confirmLabel}
                    </Button>
                </>
            }
        />
    );
}
