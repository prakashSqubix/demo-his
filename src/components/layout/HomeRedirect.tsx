import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNavigationItems } from '@/hooks/useNavigationItems';

export const HomeRedirect = () => {
    const navigate = useNavigate();
    const navItems = useNavigationItems();

    useEffect(() => {
        // Find the first available menu item
        // We prioritize other items over "More Settings" if possible, but "More Settings" is last anyway.
        const firstAvailable = navItems.find(item => item.show);

        if (firstAvailable) {
            navigate(firstAvailable.path, { replace: true });
        } else {
            // Fallback if nothing is available (should usually have at least Settings)
            navigate('/unauthorized', { replace: true });
        }
    }, [navigate, navItems]);

    return null; // Renders nothing, just redirects
};
