import React, { useMemo, useRef, useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ArrowRightLeft, Wallet, User } from './Icons';

// The NavItem component is now wrapped in React.forwardRef to allow the parent component
// to get a reference to the underlying NavLink element, which is necessary for measuring
// its position and size for the animated indicator.
const NavItem = React.forwardRef<HTMLAnchorElement, {
  to: string;
  label: string;
  icon: React.ElementType;
  isActive: boolean;
}>(({ to, label, icon: Icon, isActive }, ref) => (
  <NavLink
    ref={ref}
    to={to}
    aria-label={label}
    className={`flex flex-col items-center justify-center gap-1.5 py-2 w-full h-full transition-colors duration-200 z-10 ${
      isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
    }`}
  >
    <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
    <span className={`text-[10px] font-semibold tracking-wide ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
      {label}
    </span>
  </NavLink>
));

NavItem.displayName = 'NavItem';

const BottomNavBar: React.FC = () => {
  const location = useLocation();
  const navItemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  // State to hold the style properties for the animated indicator
  const [indicatorStyle, setIndicatorStyle] = useState({ opacity: 0, width: 0, left: 0 });

  const navItems = useMemo(() => [
    { to: '/', label: 'Home', icon: Home, match: (path: string) => path === '/' },
    { to: '/markets', label: 'Markets', icon: LayoutGrid, match: (path: string) => path.startsWith('/markets') },
    { to: '/trading', label: 'Trade', icon: ArrowRightLeft, match: (path: string) => path.startsWith('/trading') },
    { to: '/portfolio', label: 'Portfolio', icon: Wallet, match: (path: string) => path.startsWith('/portfolio') },
    { to: '/profile', label: 'Profile', icon: User, match: (path: string) => ['/profile', '/security', '/subscription'].some(p => path.startsWith(p)) },
  ], []);

  // This effect runs whenever the user navigates to a new page.
  // It finds the currently active navigation item, measures its position and width,
  // and updates the indicator's style to animate it into place.
  useEffect(() => {
    const activeItemIndex = navItems.findIndex(item => item.match(location.pathname));
    const activeNavItem = navItemRefs.current[activeItemIndex];

    if (activeNavItem) {
      setIndicatorStyle({
        opacity: 1,
        width: activeNavItem.offsetWidth,
        left: activeNavItem.offsetLeft,
      });
    } else {
      // If the active item is the Trade button (or not found), hide the indicator.
      setIndicatorStyle(prev => ({ ...prev, opacity: 0 }));
    }
  }, [location.pathname, navItems]);

  const leftItems = navItems.slice(0, 2);
  const tradeItem = navItems[2];
  const rightItems = navItems.slice(3);

  return (
    location.pathname.startsWith('/login') ? null : (
    <header className="fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border md:hidden z-50">
      <nav className="relative flex justify-between items-center h-full max-w-lg mx-auto">

        {/* Animated Indicator */}
        <div
          className="absolute top-0 h-0.5 bg-primary rounded-full transition-all duration-300 ease-in-out"
          style={indicatorStyle}
        />

        {/* Left Items */}
        <div className="flex justify-around items-center flex-1">
          {leftItems.map((item, index) => (
            <NavItem
              ref={el => { navItemRefs.current[index] = el; }}
              key={item.label}
              {...item}
              isActive={item.match(location.pathname)}
            />
          ))}
        </div>

        {/* Center Button Placeholder - makes space for the FAB */}
        <div className="w-20 flex-shrink-0" aria-hidden="true" />

        {/* Right Items */}
        <div className="flex justify-around items-center flex-1">
          {rightItems.map((item, index) => (
            <NavItem
              ref={el => { navItemRefs.current[index + 3] = el; }}
              key={item.label}
              {...item}
              isActive={item.match(location.pathname)}
            />
          ))}
        </div>

        {/* Floating Trade Button */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <NavLink
            to={tradeItem.to}
            aria-label={tradeItem.label}
            className="group flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary to-purple-600 rounded-full shadow-lg shadow-primary/30 text-primary-foreground hover:shadow-primary/50 transition-all duration-300 ease-out hover:scale-110"
          >
            <tradeItem.icon size={28} strokeWidth={2.5} className="group-hover:rotate-12 transition-transform"/>
          </NavLink>
        </div>
      </nav>
    </header>
    )
  );
};

export default BottomNavBar;
