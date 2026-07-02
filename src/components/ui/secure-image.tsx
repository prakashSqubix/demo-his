import { useEffect, useState } from 'react';
import { getFile } from '@/lib/getFile';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface SecureImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
    path?: string | null;
    fallback?: React.ReactNode;
    token?: string;
}

export const SecureImage = ({
    path,
    alt,
    className,
    fallback,
    token,
    ...props
}: SecureImageProps) => {
    const [src, setSrc] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        let mounted = true;

        if (path) {
            setLoading(true);
            setError(false);

            getFile({ key: path, token })
                .then(res => {
                    if (mounted) {
                        setSrc(res.dataUrl);
                        setLoading(false);
                    }
                })
                .catch(err => {
                    console.error('Failed to load image:', path, err);
                    if (mounted) {
                        setError(true);
                        setLoading(false);
                    }
                });
        } else {
            setSrc(null);
        }

        return () => { mounted = false; };
    }, [path, token]);

    if (loading) {
        return <Skeleton className={cn("animate-pulse bg-muted", className)} />;
    }

    if (error || !src) {
        return <>{fallback}</>;
    }

    return (
        <img
            src={src}
            alt={alt}
            className={cn("object-cover", className)}
            {...props}
        />
    );
};
