import React, { useState, useEffect } from 'react';
import { Container, Button, Row, Col, Image, Card, Navbar, Nav, Dropdown, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FaMapMarkedAlt, FaShieldAlt, FaChartLine, FaCubes, FaArrowRight, FaGlobeAsia, FaCheckCircle } from 'react-icons/fa';
import logo from '../assets/logo.jpg'; 
import bgImage from '../assets/bgImage.jpg';

const THEME_COLOR = "#66cc66";

const Landing = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [scrolled, setScrolled] = useState(false);

    // Handle Navbar background change on scroll
    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 50) {
                setScrolled(true);
            } else {
                setScrolled(false);
            }
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const changeLanguage = (lng) => i18n.changeLanguage(lng);

    return (
        <div className="landing-page font-sans bg-light">
            
            {/* =========================================
                1. STICKY NAVBAR
            ========================================== */}
            <Navbar 
                fixed="top" 
                expand="lg" 
                className={`transition-all py-3 ${scrolled ? 'bg-white shadow-sm' : 'bg-transparent'}`}
            >
                <Container className="max-w-7xl">
                    <Navbar.Brand className="d-flex align-items-center cursor-pointer" onClick={() => window.scrollTo(0,0)}>
                        <Image src={logo} style={{ width: '45px' }} className={`me-2 rounded shadow-sm ${scrolled ? '' : 'border border-white'}`} />
                        <span className={`fw-bolder fs-4 kh-moul ${scrolled ? 'text-dark' : 'text-white'}`}>
                            {t('landing.nav_brand')}
                        </span>
                    </Navbar.Brand>
                    <Navbar.Toggle aria-controls="basic-navbar-nav" className={scrolled ? '' : 'bg-white opacity-75'} />
                    <Navbar.Collapse id="basic-navbar-nav">
                        <Nav className="ms-auto align-items-center gap-3 mt-3 mt-lg-0">
                            
                            {/* Language Switcher */}
                            <Dropdown align="end">
                                <Dropdown.Toggle variant="link" className={`text-decoration-none d-flex align-items-center no-arrow fw-bold ${scrolled ? 'text-secondary' : 'text-white'}`}>
                                    <FaGlobeAsia className="me-2" size={18} />
                                    {i18n.language === 'km' ? 'ភាសាខ្មែរ' : 'English'}
                                </Dropdown.Toggle>
                                <Dropdown.Menu className="shadow border-0 rounded-4 mt-2">
                                    <Dropdown.Item onClick={() => changeLanguage('en')} className={i18n.language === 'en' ? 'text-success fw-bold' : ''}>🇺🇸 English</Dropdown.Item>
                                    <Dropdown.Item onClick={() => changeLanguage('km')} className={i18n.language === 'km' ? 'text-success fw-bold' : ''}>🇰🇭 ខ្មែរ</Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown>

                            <Button 
                                variant={scrolled ? "outline-dark" : "outline-light"} 
                                className="rounded-pill px-4 fw-bold border-2 hover-lift w-100 w-lg-auto"
                                onClick={() => navigate('/login')}
                            >
                                {t('landing.nav_login')}
                            </Button>
                            <Button 
                                variant="success" 
                                className="rounded-pill px-4 fw-bold border-0 shadow-sm hover-lift custom-bg-theme w-100 w-lg-auto"
                                onClick={() => navigate('/register')}
                            >
                                {t('landing.nav_register')}
                            </Button>
                        </Nav>
                    </Navbar.Collapse>
                </Container>
            </Navbar>

            {/* =========================================
                2. HERO SECTION
            ========================================== */}
            <section className="position-relative d-flex align-items-center" style={{ minHeight: '100vh', paddingTop: '80px' }}>
                {/* Background Image & Overlay */}
                <div className="position-absolute top-0 start-0 w-100 h-100 bg-image-pan" style={{ backgroundImage: `url(${bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center', zIndex: 0 }} />
                <div className="position-absolute top-0 start-0 w-100 h-100" style={{ background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(17, 24, 39, 0.7) 100%)', zIndex: 1 }} />
                
                <Container className="position-relative z-2">
                    <Row className="align-items-center g-5 max-w-7xl mx-auto">
                        <Col lg={7} className="text-center text-lg-start fade-in-up">
                            <div className="d-inline-flex align-items-center bg-white bg-opacity-10 rounded-pill px-3 py-1 mb-4 border border-white border-opacity-25 backdrop-blur">
                                <Badge bg="success" className="rounded-pill me-2">New</Badge>
                                <span className="text-white small fw-medium">v2.0 Real-time API Integration is live</span>
                            </div>
                            <h1 className="display-4 fw-bolder text-white mb-4 kh-moul" style={{ lineHeight: '1.2' }}>
                                {t('landing.hero_title')} <br className="d-none d-lg-block"/>
                                <span style={{ color: THEME_COLOR }}>{t('landing.hero_title_highlight')}</span>
                            </h1>
                            <p className="lead text-light mb-5 fw-normal opacity-75 pe-lg-5" style={{ fontSize: '1.2rem' }}>
                                {t('landing.hero_subtitle')}
                            </p>
                            <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center justify-content-lg-start">
                                <Button size="lg" className="rounded-pill border-0 px-5 py-3 fw-bold shadow-lg hover-lift custom-bg-theme d-flex align-items-center justify-content-center" onClick={() => navigate('/register')}>
                                    {t('landing.hero_btn_primary')} <FaArrowRight className="ms-2"/>
                                </Button>
                                <Button size="lg" variant="outline-light" className="rounded-pill px-5 py-3 fw-bold border-2 hover-lift d-flex align-items-center justify-content-center">
                                    {t('landing.hero_btn_secondary')}
                                </Button>
                            </div>
                            <div className="mt-5 d-flex align-items-center justify-content-center justify-content-lg-start text-white opacity-75 gap-4">
                                <span className="small fw-bold"><FaCheckCircle className="text-success me-1"/> No credit card</span>
                                <span className="small fw-bold"><FaCheckCircle className="text-success me-1"/> 14-day free trial</span>
                            </div>
                        </Col>
                        
                        <Col lg={5} className="d-none d-lg-block text-center fade-in-up stagger-2">
                            <div className="position-relative">
                                {/* Decorative elements */}
                                <div className="position-absolute rounded-circle blur-blob" style={{ background: THEME_COLOR, width: '300px', height: '300px', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', opacity: 0.3, filter: 'blur(60px)' }}></div>
                                
                                <Card className="border-0 bg-white bg-opacity-10 backdrop-blur rounded-4 shadow-lg overflow-hidden border border-white border-opacity-25" style={{ transform: 'rotate(2deg)', transition: 'transform 0.3s ease' }} onMouseOver={e => e.currentTarget.style.transform = 'rotate(0deg)'} onMouseOut={e => e.currentTarget.style.transform = 'rotate(2deg)'}>
                                    <div className="bg-dark bg-opacity-50 p-3 d-flex align-items-center gap-2">
                                        <div className="rounded-circle bg-danger" style={{width:'12px', height:'12px'}}></div>
                                        <div className="rounded-circle bg-warning" style={{width:'12px', height:'12px'}}></div>
                                        <div className="rounded-circle bg-success" style={{width:'12px', height:'12px'}}></div>
                                    </div>
                                    <Card.Body className="p-5 text-center">
                                        <Image src={logo} fluid style={{ maxHeight: '200px' }} className="rounded-4 shadow mb-4" />
                                        <h4 className="text-white fw-bold mb-0">System Dashboard</h4>
                                        <p className="text-white opacity-50 small m-0">Secure. Fast. Reliable.</p>
                                    </Card.Body>
                                </Card>
                            </div>
                        </Col>
                    </Row>
                </Container>
                
                {/* Curved Bottom Divider */}
                <div className="position-absolute bottom-0 w-100" style={{ zIndex: 2, overflow: 'hidden', lineHeight: 0 }}>
                    <svg viewBox="0 0 1200 120" preserveAspectRatio="none" style={{ display: 'block', width: 'calc(100% + 1.3px)', height: '100px', transform: 'rotate(180deg)' }}>
                        <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z" fill="#f8f9fa"></path>
                    </svg>
                </div>
            </section>

            {/* =========================================
                3. FEATURES SECTION
            ========================================== */}
            <section className="py-5 bg-light" id="features">
                <Container className="max-w-7xl py-5">
                    <div className="text-center mb-5 fade-in-up">
                        <h2 className="fw-bolder text-dark kh-moul mb-3">{t('landing.features_title')}</h2>
                        <p className="text-secondary fs-5 max-w-3xl mx-auto">{t('landing.features_subtitle')}</p>
                    </div>

                    <Row className="g-4">
                        <Col md={6} lg={3}>
                            <Card className="h-100 border-0 shadow-sm rounded-4 p-3 hover-lift transition-all feature-card">
                                <Card.Body>
                                    <div className="icon-box bg-success bg-opacity-10 text-success rounded-4 d-flex align-items-center justify-content-center mb-4" style={{width: '60px', height: '60px'}}>
                                        <FaMapMarkedAlt size={28}/>
                                    </div>
                                    <h5 className="fw-bold text-dark">{t('landing.feat_1_title')}</h5>
                                    <p className="text-secondary small mb-0">{t('landing.feat_1_desc')}</p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col md={6} lg={3}>
                            <Card className="h-100 border-0 shadow-sm rounded-4 p-3 hover-lift transition-all feature-card">
                                <Card.Body>
                                    <div className="icon-box bg-primary bg-opacity-10 text-primary rounded-4 d-flex align-items-center justify-content-center mb-4" style={{width: '60px', height: '60px'}}>
                                        <FaCubes size={28}/>
                                    </div>
                                    <h5 className="fw-bold text-dark">{t('landing.feat_2_title')}</h5>
                                    <p className="text-secondary small mb-0">{t('landing.feat_2_desc')}</p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col md={6} lg={3}>
                            <Card className="h-100 border-0 shadow-sm rounded-4 p-3 hover-lift transition-all feature-card">
                                <Card.Body>
                                    <div className="icon-box bg-warning bg-opacity-10 text-warning rounded-4 d-flex align-items-center justify-content-center mb-4" style={{width: '60px', height: '60px'}}>
                                        <FaShieldAlt size={28}/>
                                    </div>
                                    <h5 className="fw-bold text-dark">{t('landing.feat_3_title')}</h5>
                                    <p className="text-secondary small mb-0">{t('landing.feat_3_desc')}</p>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col md={6} lg={3}>
                            <Card className="h-100 border-0 shadow-sm rounded-4 p-3 hover-lift transition-all feature-card">
                                <Card.Body>
                                    <div className="icon-box bg-info bg-opacity-10 text-info rounded-4 d-flex align-items-center justify-content-center mb-4" style={{width: '60px', height: '60px'}}>
                                        <FaChartLine size={28}/>
                                    </div>
                                    <h5 className="fw-bold text-dark">{t('landing.feat_4_title')}</h5>
                                    <p className="text-secondary small mb-0">{t('landing.feat_4_desc')}</p>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* =========================================
                4. CALL TO ACTION (CTA) BANNER
            ========================================== */}
            <section className="py-5 my-5">
                <Container className="max-w-6xl">
                    <Card className="border-0 rounded-4 overflow-hidden shadow-lg bg-dark text-white position-relative hover-lift-subtle transition-all">
                        <div className="position-absolute top-0 end-0 w-50 h-100 bg-success opacity-10" style={{ clipPath: 'polygon(20% 0, 100% 0, 100% 100%, 0% 100%)' }}></div>
                        <Card.Body className="p-5 p-lg-5 text-center position-relative z-1">
                            <h2 className="fw-bolder mb-3">{t('landing.cta_title')}</h2>
                            <p className="lead opacity-75 mb-4 max-w-2xl mx-auto">{t('landing.cta_subtitle')}</p>
                            <Button size="lg" className="rounded-pill border-0 px-5 py-3 fw-bold shadow hover-lift custom-bg-theme" onClick={() => navigate('/register')}>
                                {t('landing.nav_register')}
                            </Button>
                        </Card.Body>
                    </Card>
                </Container>
            </section>

            {/* =========================================
                5. FOOTER
            ========================================== */}
            <footer className="bg-white py-4 border-top">
                <Container className="max-w-7xl d-flex flex-column flex-md-row justify-content-between align-items-center">
                    <div className="d-flex align-items-center mb-3 mb-md-0">
                        <Image src={logo} style={{ width: '30px' }} className="me-2 rounded" />
                        <span className="fw-bold text-dark">{t('landing.nav_brand')}</span>
                    </div>
                    <p className="text-muted small mb-0 fw-medium">
                        {t('landing.footer_rights')}
                    </p>
                </Container>
            </footer>

            {/* =========================================
                CUSTOM CSS STYLES
            ========================================== */}
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .font-sans { font-family: 'Inter', sans-serif; }
                .max-w-6xl { max-width: 1000px; margin: 0 auto; }
                .max-w-7xl { max-width: 1400px; margin: 0 auto; }
                
                .custom-bg-theme { background-color: ${THEME_COLOR} !important; color: white; }
                .custom-bg-theme:hover { background-color: #55b355 !important; }
                
                .backdrop-blur { backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); }
                .cursor-pointer { cursor: pointer; }
                .no-arrow::after { display: none !important; }

                /* Background Ken Burns Pan Animation */
                .bg-image-pan { animation: panBg 30s linear infinite alternate; }
                @keyframes panBg { 0% { transform: scale(1.05); } 100% { transform: scale(1.15) translate(-2%, 2%); } }

                /* Hover Interactions */
                .hover-lift { transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s; }
                .hover-lift:hover { transform: translateY(-4px); box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04) !important; }
                
                .hover-lift-subtle { transition: transform 0.3s ease; }
                .hover-lift-subtle:hover { transform: translateY(-2px); }

                /* Feature Card Hover Specifics */
                .feature-card:hover { border-color: rgba(102, 204, 102, 0.3) !important; }
                .feature-card:hover .icon-box { background-color: ${THEME_COLOR} !important; color: white !important; transform: scale(1.1); transition: all 0.3s ease; }

                /* Entrance Animations */
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
                .fade-in-up { opacity: 0; animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .stagger-2 { animation-delay: 0.2s; }
            `}</style>
        </div>
    );
};

export default Landing;