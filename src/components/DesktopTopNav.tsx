import { FC } from 'react';
import { useLocation } from 'react-router-dom';
import { useTonConnectModal, useTonAddress } from '@tonconnect/ui-react';
import { MyStrategiesIcon, StrategiesIcon } from '@/components/icons';

interface DesktopTopNavProps {
    onNavigate: (path: string) => void;
}

const NAV_ITEMS = [
    { label: 'Strategies', path: '/leaderboard', icon: StrategiesIcon, matchPaths: ['/leaderboard', '/social-trade'] },
    { label: 'My Strategies', path: '/', icon: MyStrategiesIcon, matchPaths: ['/', '/my-strategies', '/trader-code'] },
];

export const DesktopTopNav: FC<DesktopTopNavProps> = ({ onNavigate }) => {
    const location = useLocation();
    const { open: openConnectModal } = useTonConnectModal();
    const address = useTonAddress();

    const isActive = (matchPaths: string[]) =>
        matchPaths.some(p =>
            p === '/'
                ? location.pathname === '/' || location.pathname === '/my-strategies'
                : location.pathname.startsWith(p)
        );

    const shortAddress = address
        ? `${address.slice(0, 4)}...${address.slice(-4)}`
        : null;

    return (
        <header
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: 64,
                background: '#111111',
                borderBottom: '1px solid #222222',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 32px',
                zIndex: 1000,
                backdropFilter: 'blur(12px)',
            }}
        >
            {/* Logo */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    cursor: 'pointer',
                }}
                onClick={() => onNavigate('/leaderboard')}
            >
                <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: 'linear-gradient(135deg, #FFD235 0%, #FF9500 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16,
                    fontWeight: 800,
                    color: '#000',
                }}>T</div>
                <span style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: '#fff',
                    letterSpacing: '-0.3px',
                }}>TractionEye</span>
            </div>

            {/* Nav Links */}
            <nav style={{ display: 'flex', gap: 4 }}>
                {NAV_ITEMS.map(({ label, path, matchPaths }) => {
                    const active = isActive(matchPaths);
                    return (
                        <button
                            key={path}
                            onClick={() => onNavigate(path)}
                            style={{
                                background: active ? 'rgba(255, 210, 53, 0.1)' : 'transparent',
                                border: 'none',
                                borderRadius: 8,
                                padding: '8px 16px',
                                color: active ? '#FFD235' : '#9CA3AF',
                                fontSize: 14,
                                fontWeight: active ? 600 : 400,
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                fontFamily: 'inherit',
                                letterSpacing: '0.1px',
                            }}
                            onMouseEnter={e => {
                                if (!active) (e.target as HTMLButtonElement).style.color = '#fff';
                            }}
                            onMouseLeave={e => {
                                if (!active) (e.target as HTMLButtonElement).style.color = '#9CA3AF';
                            }}
                        >
                            {label}
                        </button>
                    );
                })}
            </nav>

            {/* Wallet Connect */}
            <button
                onClick={openConnectModal}
                style={{
                    background: address ? 'transparent' : 'linear-gradient(135deg, #FFD235 0%, #FF9500 100%)',
                    border: address ? '1px solid #333' : 'none',
                    borderRadius: 10,
                    padding: '9px 18px',
                    color: address ? '#9CA3AF' : '#000',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    fontFamily: 'inherit',
                    letterSpacing: '0.2px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                }}
                onMouseEnter={e => {
                    const btn = e.currentTarget;
                    if (address) btn.style.borderColor = '#555';
                    else btn.style.opacity = '0.9';
                }}
                onMouseLeave={e => {
                    const btn = e.currentTarget;
                    if (address) btn.style.borderColor = '#333';
                    else btn.style.opacity = '1';
                }}
            >
                {address ? (
                    <>
                        <span style={{
                            width: 8, height: 8, borderRadius: '50%',
                            background: '#22c55e', display: 'inline-block'
                        }} />
                        {shortAddress}
                    </>
                ) : 'Connect Wallet'}
            </button>
        </header>
    );
};
