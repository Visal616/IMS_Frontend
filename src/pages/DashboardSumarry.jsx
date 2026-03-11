import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Badge, Table, Button, Spinner } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
    FaBoxes, FaExclamationTriangle, FaShoppingCart, FaUsers, 
    FaPlus, FaArrowRight, FaFileInvoiceDollar, FaChartLine 
} from 'react-icons/fa';

const THEME_COLOR = "#66cc66";

const DashboardSummary = () => {
    const { t } = useTranslation();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    // MOCK DATA: Replace these with your actual API calls
    const [stats, setStats] = useState({
        totalProducts: 0,
        lowStock: 0,
        pendingOrders: 0,
        totalSuppliers: 0
    });
    const [recentOrders, setRecentOrders] = useState([]);
    const [lowStockItems, setLowStockItems] = useState([]);

    useEffect(() => {
        // Simulate an API Fetch
        setTimeout(() => {
            setStats({
                totalProducts: 1245,
                lowStock: 8,
                pendingOrders: 12,
                totalSuppliers: 45
            });
            setRecentOrders([
                { id: 'PO-1024', supplier: 'BuildMat Corp', date: '2026-02-23', amount: 4500.00, status: 'Pending' },
                { id: 'PO-1023', supplier: 'SteelWorks Ltd', date: '2026-02-22', amount: 12500.50, status: 'Received' },
                { id: 'PO-1022', supplier: 'Cement Pro', date: '2026-02-20', amount: 890.00, status: 'Paid' },
                { id: 'PO-1021', supplier: 'Lumber King', date: '2026-02-19', amount: 3200.00, status: 'Received' },
            ]);
            setLowStockItems([
                { name: 'Cement 50kg Bag', qty: 15, min: 50 },
                { name: 'Steel Rebar 12mm', qty: 45, min: 100 },
                { name: 'Floor Tile 60x60', qty: 10, min: 30 },
            ]);
            setLoading(false);
        }, 1000);
    }, []);

    const StatCard = ({ title, value, icon, color, bgCol }) => (
        <Card className="border-0 shadow-sm rounded-4 stat-card h-100 overflow-hidden">
            <Card.Body className="p-4 d-flex align-items-center position-relative">
                <div 
                    className="position-absolute rounded-circle opacity-25" 
                    style={{ backgroundColor: color, width: '100px', height: '100px', top: '-20px', right: '-20px' }}
                ></div>
                <div 
                    className="d-flex align-items-center justify-content-center rounded-4 me-3 flex-shrink-0" 
                    style={{ width: '60px', height: '60px', backgroundColor: bgCol, color: color }}
                >
                    {icon}
                </div>
                <div>
                    <h6 className="text-muted fw-bold mb-1 small text-uppercase" style={{ letterSpacing: '0.5px' }}>{title}</h6>
                    {loading ? (
                        <Spinner animation="grow" size="sm" style={{ color: color }} />
                    ) : (
                        <h3 className="fw-bold mb-0 text-dark">{value}</h3>
                    )}
                </div>
            </Card.Body>
        </Card>
    );

    return (
        <Container fluid className="px-0 fade-in">
            {/* --- Header Section --- */}
            <div className="mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3">
                <div>
                    <h3 className="fw-bold text-dark mb-1 kh-moul">
                        {t('dashboard.welcome')} {user?.fullName || 'Admin'}! 👋
                    </h3>
                    <p className="text-muted mb-0">{t('dashboard.overview')}</p>
                </div>
                <div className="text-muted small fw-medium bg-white px-3 py-2 rounded-pill shadow-sm border">
                    {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
            </div>

            {/* --- Summary Cards Row --- */}
            <Row className="g-3 mb-4">
                <Col xs={12} sm={6} xl={3}>
                    <StatCard 
                        title={t('dashboard.total_products')} 
                        value={stats.totalProducts} 
                        icon={<FaBoxes size={28} />} 
                        color="#3b82f6" 
                        bgCol="#eff6ff" 
                    />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                    <StatCard 
                        title={t('dashboard.low_stock')} 
                        value={stats.lowStock} 
                        icon={<FaExclamationTriangle size={28} />} 
                        color="#ef4444" 
                        bgCol="#fef2f2" 
                    />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                    <StatCard 
                        title={t('dashboard.pending_orders')} 
                        value={stats.pendingOrders} 
                        icon={<FaShoppingCart size={28} />} 
                        color="#f59e0b" 
                        bgCol="#fffbeb" 
                    />
                </Col>
                <Col xs={12} sm={6} xl={3}>
                    <StatCard 
                        title={t('dashboard.total_suppliers')} 
                        value={stats.totalSuppliers} 
                        icon={<FaUsers size={28} />} 
                        color={THEME_COLOR} 
                        bgCol={`${THEME_COLOR}15`} 
                    />
                </Col>
            </Row>

            {/* --- Main Content Split --- */}
            <Row className="g-4">
                {/* Left Column: Recent Orders */}
                <Col xs={12} lg={8}>
                    <Card className="border-0 shadow-sm rounded-4 h-100">
                        <Card.Header className="bg-white border-0 pt-4 pb-0 px-4 d-flex justify-content-between align-items-center">
                            <h6 className="fw-bold mb-0 text-dark"><FaFileInvoiceDollar className="me-2 text-muted"/>{t('dashboard.recent_orders')}</h6>
                            <Button variant="link" className="text-decoration-none small p-0 fw-bold" style={{ color: THEME_COLOR }} onClick={() => navigate('/purchase')}>
                                {t('dashboard.view_all')} <FaArrowRight size={12}/>
                            </Button>
                        </Card.Header>
                        <Card.Body className="px-4">
                            <Table responsive hover className="align-middle mb-0">
                                <thead className="text-secondary small text-uppercase bg-light">
                                    <tr>
                                        <th className="py-3 rounded-start">Order ID</th>
                                        <th>Supplier</th>
                                        <th>Date</th>
                                        <th>Total</th>
                                        <th className="rounded-end">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        [...Array(4)].map((_, i) => (
                                            <tr key={i}>
                                                <td colSpan="5" className="py-3"><div className="skeleton-line w-100"></div></td>
                                            </tr>
                                        ))
                                    ) : recentOrders.map((order, index) => (
                                        <tr key={index}>
                                            <td className="fw-bold text-muted">{order.id}</td>
                                            <td className="fw-medium">{order.supplier}</td>
                                            <td>{new Date(order.date).toLocaleDateString()}</td>
                                            <td className="fw-bold">${order.amount.toFixed(2)}</td>
                                            <td>
                                                <Badge bg={order.status === 'Received' || order.status === 'Paid' ? 'success' : 'warning'} className="rounded-pill px-3 py-2 fw-normal">
                                                    {order.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>

                {/* Right Column: Alerts & Quick Actions */}
                <Col xs={12} lg={4}>
                    <Row className="g-4">
                        {/* Needs Attention / Low Stock Widget */}
                        <Col xs={12}>
                            <Card className="border-0 shadow-sm rounded-4" style={{ borderTop: '4px solid #ef4444' }}>
                                <Card.Body className="p-4">
                                    <h6 className="fw-bold mb-3 text-dark">
                                        <FaExclamationTriangle className="me-2 text-danger"/> {t('dashboard.needs_attention')}
                                    </h6>
                                    {loading ? (
                                        <div className="skeleton-line w-100 mb-2"></div>
                                    ) : lowStockItems.map((item, idx) => (
                                        <div key={idx} className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-light">
                                            <div>
                                                <div className="fw-medium small text-dark">{item.name}</div>
                                                <div className="text-muted" style={{fontSize: '0.7rem'}}>Min required: {item.min}</div>
                                            </div>
                                            <Badge bg="danger" className="rounded-pill px-2 py-1">
                                                {item.qty} Left
                                            </Badge>
                                        </div>
                                    ))}
                                </Card.Body>
                            </Card>
                        </Col>

                        {/* Quick Actions Widget */}
                        <Col xs={12}>
                            <Card className="border-0 shadow-sm rounded-4 bg-white">
                                <Card.Body className="p-4">
                                    <h6 className="fw-bold mb-3 text-muted">{t('dashboard.quick_actions')}</h6>
                                    <div className="d-grid gap-2">
                                        <Button variant="outline-success" className="d-flex justify-content-between align-items-center fw-bold py-2 rounded-3 border-2" onClick={() => navigate('/purchase')}>
                                            <span className="d-flex align-items-center"><FaPlus className="me-2"/> {t('dashboard.create_po')}</span>
                                            <FaArrowRight size={12}/>
                                        </Button>
                                        <Button variant="outline-primary" className="d-flex justify-content-between align-items-center fw-bold py-2 rounded-3 border-2" onClick={() => navigate('/products')}>
                                            <span className="d-flex align-items-center"><FaBoxes className="me-2"/> {t('dashboard.add_product')}</span>
                                            <FaArrowRight size={12}/>
                                        </Button>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Col>
            </Row>

            {/* Custom Styles specifically for the Dashboard internals */}
            <style>{`
                .kh-moul { font-family: "Kantumruy Pro", sans-serif; }
                .fade-in { animation: fadeIn 0.5s ease-in; }
                
                .stat-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
                .stat-card:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.05) !important; }
                
                .skeleton-line {
                    height: 15px;
                    background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
                    background-size: 200% 100%;
                    animation: skeleton-loading 1.5s infinite;
                    border-radius: 4px;
                }
                
                @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes skeleton-loading { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
            `}</style>
        </Container>
    );
};

export default DashboardSummary;