import { useEffect, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Navbar, Nav, Form, InputGroup, Image, Badge, Button, Dropdown } from 'react-bootstrap';
import { 
    FaBuilding, FaUserShield, FaBoxes, FaShoppingCart, FaUsers, 
    FaSignOutAlt, FaSearch, FaBell, FaExchangeAlt, FaMapMarkerAlt, FaUser, FaCaretDown,
    FaBars, FaGlobeAsia, FaMoon, FaSun,
    FaFileInvoice
} from 'react-icons/fa';
import { FaBoxesPacking } from 'react-icons/fa6';

import logo from '../assets/logo.jpg'; 
import "../index.css";

const THEME_COLOR = "#66cc66";
const IMAGE_BASE_URL = 'http://localhost:8080/uploads/';

const DashboardLayout = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { t, i18n } = useTranslation();
    
    // --- Responsive State ---
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
    const [darkMode, setDarkMode] = useState(false);
    
    // Data States
    const [selectedBranchId, setSelectedBranchId] = useState(localStorage.getItem('selectedBranchId'));
    const [branchName, setBranchName] = useState('Select Branch');

    // Handle Window Resize for Mobile
    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 768;
            setIsMobile(mobile);
            if (!mobile) setSidebarOpen(true); // Always open on Desktop
            if (mobile) setSidebarOpen(false); // Always closed by default on Mobile
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // 1. Initialize & Find Branch Info
    useEffect(() => {
        const storedBranchId = localStorage.getItem('selectedBranchId');
        if (!storedBranchId) {
            navigate('/dashboard'); 
            return;
        }

        setSelectedBranchId(storedBranchId);

        if (user && user.branches) {
            const activeBranch = user.branches.find(b => String(b.branchId) === String(storedBranchId));
            if (activeBranch) {
                setBranchName(activeBranch.branchName);
            }
        }
    }, [user, navigate]);

    const handleLogout = () => {
        localStorage.clear(); 
        logout();
        navigate('/login');
    };

    const handleSwitchBranch = () => {
        localStorage.removeItem('selectedBranchId'); 
        navigate('/dashboard'); 
    };

    // SAFEGUARDED TRANSLATION CHANGER
    const changeLanguage = (lng) => {
        if (i18n && typeof i18n.changeLanguage === 'function') {
            i18n.changeLanguage(lng);
        } else {
            console.warn("Language switcher is currently unavailable.");
        }
    };

    // Closes sidebar on mobile when a link is clicked
    const handleMenuClick = () => {
        if (isMobile) setSidebarOpen(false);
    };

    const getLinkClass = (path) => {
        const isActive = location.pathname === path;
        return `nav-link rounded-3 px-3 py-2 d-flex align-items-center mb-1 transition-all ${
            isActive 
                ? "active-link fw-bold" 
                : `${darkMode ? 'text-light opacity-75' : 'text-secondary'} hover-bg-light`
        }`;
    };

    const userRole = typeof user?.role === 'string' 
        ? user.role.toUpperCase() 
        : (user?.role?.roleName || 'STAFF').toUpperCase();

    // Menu Configuration
    const MENU_ITEMS = [
        {
            sectionKey: "menu.management", 
            items: [
                { path: "/companies", labelKey: "menu.companies", icon: <FaBuilding size={18} />, roles: ['ADMIN'] },
                { path: "/branch", labelKey: "menu.branch", icon: <FaBuilding size={18} />, roles: ['ADMIN'] },
                { path: "/roles", labelKey: "menu.roles", icon: <FaUserShield size={18} />, roles: ['ADMIN'] },
                { path: "/users", labelKey: "menu.users", icon: <FaUsers size={18} />, roles: ['ADMIN'] }
            ]
        },
        {
            sectionKey: "menu.operations", 
            items: [
                { path: "/categories", labelKey: "menu.categories", icon: <FaBoxes size={18} />, roles: ['ADMIN', 'STAFF'] },
                { path: "/products", labelKey: "menu.products", icon: <FaBoxesPacking size={18} />, roles: ['ADMIN', 'STAFF'] },
                { path: "/suppliers", labelKey: "menu.suppliers", icon: <FaUsers size={18} />, roles: ['ADMIN', 'STAFF'] },
                { path: "/customers", labelKey: "menu.customers", icon: <FaUser size={18} />, roles: ['ADMIN', 'STAFF'] },
                { path: "/purchase", labelKey: "menu.purchase", icon: <FaShoppingCart size={18} />, roles: ['ADMIN', 'STAFF'] },
                { path: "/orders", labelKey: "menu.orders", icon: <FaShoppingCart size={18} />, roles: ['ADMIN', 'STAFF'] },
                { path: "/product-transfer", labelKey: "menu.product_transfer", icon: <FaExchangeAlt size={18} />, roles: ['ADMIN', 'STAFF'] },
                { path: "/reports", labelKey: "menu.reports", icon: <FaFileInvoice size={18} />, roles: ['ADMIN', 'STAFF'] },
            ]
        }
    ];

    if (!selectedBranchId) return null;

    // Theming styles
    const bgMain = darkMode ? '#111827' : '#f9fafb';
    const bgSidebar = darkMode ? '#1f2937' : '#ffffff';
    const textMain = darkMode ? '#f3f4f6' : '#1f2937';
    const borderCol = darkMode ? '#374151' : '#e5e7eb';

    // Construct image URL safely
    const profileImageSrc = user?.profileImageUrl 
        ? `${IMAGE_BASE_URL}${user.profileImageUrl}` 
        : `https://ui-avatars.com/api/?name=${user?.fullName || 'User'}&background=66cc66&color=fff`;

    return (
        <div className="d-flex vh-100 overflow-hidden" style={{ backgroundColor: bgMain, color: textMain, fontFamily: '"Inter", "Kantumruy Pro", sans-serif' }}>
            
            {/* --- MOBILE OVERLAY (Dark background when sidebar is open on phone) --- */}
            {isMobile && sidebarOpen && (
                <div 
                    className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50" 
                    style={{ zIndex: 1035 }} 
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* --- SIDEBAR --- */}
            <div 
                className={`d-flex flex-column shadow-sm transition-all ${isMobile ? 'position-fixed h-100' : ''}`} 
                style={{ 
                    width: isMobile ? '260px' : (sidebarOpen ? '260px' : '80px'),
                    left: isMobile ? (sidebarOpen ? '0' : '-260px') : '0', 
                    backgroundColor: bgSidebar, 
                    borderRight: `1px solid ${borderCol}`,
                    zIndex: 1040,
                }}
            >
                {/* 1. SIDEBAR HEADER */}
                <div className="p-3 border-bottom d-flex align-items-center justify-content-center" style={{ height: '70px', borderColor: borderCol }}>
                    <Image 
                        src={logo} 
                        className={`rounded shadow-sm border ${sidebarOpen || isMobile ? 'me-3' : ''} transition-all`} 
                        style={{ width: sidebarOpen || isMobile ? '45px' : '35px', height: sidebarOpen || isMobile ? '45px' : '35px', objectFit: 'contain', backgroundColor: '#fff' }} 
                    />
                    {(sidebarOpen || isMobile) && (
                        <div className="overflow-hidden fade-in">
                            <h6 className="fw-bold mb-0 text-truncate" style={{ color: textMain, fontSize: '0.95rem' }} title={user?.company?.companyName}>
                                {user?.company?.companyName || t('header.setup_company')}
                            </h6>
                            <div className="text-success small fw-bold text-truncate mt-1" style={{ fontSize: '0.75rem' }}>
                                <FaMapMarkerAlt className="me-1"/> {branchName}
                            </div>
                        </div>
                    )}
                </div>
                
                {/* 2. MENU */}
                <div className="flex-grow-1 overflow-auto px-2 py-3 custom-scrollbar">
                    {sidebarOpen || isMobile ? (
                        <Button 
                            variant={darkMode ? "outline-light" : "outline-secondary"} 
                            size="sm" 
                            className="w-100 mb-4 border-0 fw-bold d-flex align-items-center justify-content-center py-2" 
                            style={{ backgroundColor: darkMode ? '#374151' : '#f3f4f6' }}
                            onClick={handleSwitchBranch}
                        >
                            <FaExchangeAlt className="me-2" style={{ color: THEME_COLOR }} /> {t('header.switch_branch')}
                        </Button>
                    ) : (
                        <div className="text-center mb-4 cursor-pointer" onClick={handleSwitchBranch} title={t('header.switch_branch')}>
                            <div className="p-2 rounded-circle d-inline-block" style={{ backgroundColor: darkMode ? '#374151' : '#f3f4f6' }}>
                                <FaExchangeAlt style={{ color: THEME_COLOR }} />
                            </div>
                        </div>
                    )}

                    <Nav className="flex-column gap-1">
                        {MENU_ITEMS.map((section, index) => {
                            const visibleItems = section.items.filter(item => item.roles.includes(userRole));
                            if (visibleItems.length === 0) return null;

                            return (
                                <div key={index} className="mb-2">
                                    {section.sectionKey && (sidebarOpen || isMobile) && (
                                        <small className="px-3 mt-3 mb-2 d-block fw-bold text-uppercase fade-in" style={{ fontSize: '0.7rem', letterSpacing: '0.5px', color: '#9ca3af' }}>
                                            {t(section.sectionKey)}
                                        </small>
                                    )}
                                    {section.sectionKey && (!sidebarOpen && !isMobile) && <hr className="my-2 opacity-25" />}
                                    
                                    {visibleItems.map((item) => (
                                        <Link 
                                            key={item.path} 
                                            to={item.path} 
                                            onClick={handleMenuClick} 
                                            className={getLinkClass(item.path)} 
                                            style={{ justifyContent: (sidebarOpen || isMobile) ? 'flex-start' : 'center' }} 
                                            title={(!sidebarOpen && !isMobile) ? t(item.labelKey) : ''}
                                        >
                                            <span style={{ minWidth: '24px', display: 'flex', justifyContent: 'center' }}>{item.icon}</span>
                                            {(sidebarOpen || isMobile) && <span className="ms-3 fade-in">{t(item.labelKey)}</span>}
                                        </Link>
                                    ))}
                                </div>
                            );
                        })}
                    </Nav>
                </div>
            </div>

            {/* --- MAIN CONTENT WRAPPER --- */}
            <div className="flex-grow-1 d-flex flex-column overflow-hidden w-100">
                
                {/* 4. NAVBAR (TOP HEADER) */}
                <Navbar className="px-3 px-md-4 border-bottom shadow-sm align-items-center justify-content-between" style={{ backgroundColor: bgSidebar, height: '70px', borderColor: borderCol, zIndex: 1030 }}>
                    
                    <div className="d-flex align-items-center">
                        <Button variant="link" className="p-0 me-3 text-secondary" onClick={() => setSidebarOpen(!sidebarOpen)}>
                            <FaBars size={22} />
                        </Button>
                        
                        {/* Search Box */}
                        <div className="d-none d-md-block" style={{ width: '250px' }}>
                            <InputGroup>
                                <InputGroup.Text className="border-end-0 ps-3" style={{ backgroundColor: darkMode ? '#374151' : '#f3f4f6', borderColor: 'transparent' }}>
                                    <FaSearch className="text-muted" size={14} />
                                </InputGroup.Text>
                                <Form.Control 
                                    className="border-start-0 shadow-none py-2 small" 
                                    placeholder={t('header.search')}
                                    style={{ backgroundColor: darkMode ? '#374151' : '#f3f4f6', borderColor: 'transparent', color: textMain }}
                                />
                            </InputGroup>
                        </div>
                    </div>

                    {/* Right Action Icons */}
                    <div className="d-flex align-items-center gap-3 gap-md-4">
                        
                        <Dropdown align="end" className="d-none d-sm-block">
                            <Dropdown.Toggle variant="link" className="text-secondary p-0 no-arrow d-flex align-items-center">
                                <FaGlobeAsia size={20} />
                            </Dropdown.Toggle>
                            <Dropdown.Menu className="shadow-lg border-0 rounded-3 mt-3">
                                <Dropdown.Item onClick={() => changeLanguage('en')} className={i18n.language === 'en' ? 'fw-bold text-success' : ''}>🇺🇸 English</Dropdown.Item>
                                <Dropdown.Item onClick={() => changeLanguage('km')} className={i18n.language === 'km' ? 'fw-bold text-success' : ''}>🇰🇭 ខ្មែរ</Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown>

                        <div className="cursor-pointer text-secondary d-flex align-items-center" onClick={() => setDarkMode(!darkMode)}>
                            {darkMode ? <FaSun size={20} className="text-warning"/> : <FaMoon size={20} />}
                        </div>

                        {/* Notification Bell Dropdown */}
                        <Dropdown align="end">
                            <Dropdown.Toggle as="div" className="position-relative cursor-pointer text-secondary d-flex align-items-center no-arrow">
                                <FaBell size={20} />
                                <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle border border-light p-1" style={{fontSize:'0.55rem'}}>1</Badge>
                            </Dropdown.Toggle>
                            <Dropdown.Menu className="shadow-lg border-0 mt-3 rounded-4 p-3 text-center" style={{ width: '260px', backgroundColor: bgSidebar }}>
                                <div className="p-3 bg-light rounded-3 mb-2">
                                    <FaBell size={32} className="text-warning mb-2 opacity-75" />
                                    <p className="mb-0 fw-bold text-dark" style={{ fontSize: '0.85rem' }}>Notification System</p>
                                    <p className="mb-0 text-muted small mt-1">This feature will be updated and available in the next version!</p>
                                </div>
                            </Dropdown.Menu>
                        </Dropdown>

                        {/* Profile Dropdown */}
                        <Dropdown align="end">
                            <Dropdown.Toggle as="div" className="d-flex align-items-center border-start ps-3 cursor-pointer no-arrow" style={{ borderColor: borderCol }}>
                                <div className="text-end me-3 d-none d-md-flex flex-column align-items-end" style={{lineHeight: '1.2'}}>
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="fw-bold small" style={{ color: textMain }}>{user?.fullName || 'User'}</span>
                                        <Badge bg={userRole === 'ADMIN' ? 'danger' : 'primary'} style={{fontSize: '0.6rem'}}>{userRole}</Badge>
                                    </div>
                                    <span className="text-muted small" style={{ fontSize: '0.75rem' }}>{user?.email}</span>
                                </div>
                                <Image 
                                    src={profileImageSrc} 
                                    roundedCircle 
                                    className="border shadow-sm bg-white"
                                    style={{ width: '38px', height: '38px', objectFit: 'cover' }}
                                />
                                <FaCaretDown className="ms-2 text-muted small d-none d-md-block" />
                            </Dropdown.Toggle>

                            <Dropdown.Menu className="shadow-lg border-0 mt-3 rounded-4 p-2" style={{ minWidth: '220px', backgroundColor: bgSidebar }}>
                                <div className="px-3 py-2 d-md-none border-bottom mb-2" style={{ borderColor: borderCol }}>
                                    <div className="fw-bold" style={{ color: textMain }}>{user?.fullName}</div>
                                    <div className="text-muted small">{user?.email}</div>
                                </div>
                                <Dropdown.Item onClick={() => navigate('/profile')} className="rounded py-2 d-flex align-items-center" style={{ color: textMain }}>
                                    <FaUser className="me-3 text-muted"/> {t('header.profile')}
                                </Dropdown.Item>
                                
                                {/* Mobile-only Language Switcher */}
                                <div className="d-sm-none">
                                    <Dropdown.Divider style={{ borderColor: borderCol }} />
                                    <Dropdown.Header className="small">Language</Dropdown.Header>
                                    <Dropdown.Item onClick={() => changeLanguage('en')} className={i18n.language === 'en' ? 'fw-bold text-success' : ''}>🇺🇸 English</Dropdown.Item>
                                    <Dropdown.Item onClick={() => changeLanguage('km')} className={i18n.language === 'km' ? 'fw-bold text-success' : ''}>🇰🇭 ខ្មែរ</Dropdown.Item>
                                </div>

                                <Dropdown.Divider style={{ borderColor: borderCol }} />
                                <Dropdown.Item onClick={handleLogout} className="text-danger rounded py-2 d-flex align-items-center">
                                    <FaSignOutAlt className="me-3"/> {t('header.logout')}
                                </Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown>
                    </div>
                </Navbar>

                {/* 5. PAGE CONTENT (Outlet) */}
                <main className="p-3 p-md-4 overflow-auto flex-grow-1 custom-scrollbar position-relative w-100">
                    <Outlet context={{ darkMode, THEME_COLOR }} />
                </main>
            </div>

            <style>{`
                .no-arrow::after { display: none !important; }
                .cursor-pointer { cursor: pointer; }
                .transition-all { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
                .hover-bg-light:hover { background-color: ${darkMode ? '#374151' : '#f3f4f6'}; }
                .fade-in { animation: fadeIn 0.3s ease-in-out; white-space: nowrap; }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                
                /* Fixed Active Link Visibility */
                .active-link {
                    background-color: ${THEME_COLOR}25 !important;
                    color: ${darkMode ? THEME_COLOR : '#1b5e20'} !important;
                }
                .active-link svg {
                    color: ${THEME_COLOR} !important;
                }
                
                .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: #94a3b8; }
            `}</style>
        </div>
    );
};

export default DashboardLayout;