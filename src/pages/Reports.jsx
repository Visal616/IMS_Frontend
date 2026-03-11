import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Card, Button, Form, Table, Badge, Spinner, Pagination, InputGroup } from 'react-bootstrap';
import { 
    FaFileExcel, FaFilePdf, FaDownload, FaHistory, 
    FaCogs, FaChartLine, FaRegCalendarAlt, FaSearch, FaFilter, 
    FaSort, FaSortUp, FaSortDown, FaStore, FaUsers, FaMoneyCheckAlt, FaTruck
} from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { reportService } from '../api/reportService';

const Reports = () => {
    const { t } = useTranslation();
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    
    // --- History Feature States ---
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterFormat, setFilterFormat] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'generatedAt', direction: 'desc' });
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // --- Authentication & User Data ---
    const currentBranchId = localStorage.getItem('selectedBranchId'); 
    const companyId = localStorage.getItem('selectedCompanyId'); 
    const userId = localStorage.getItem('userId') || "";

    const getRealRole = () => {
        const savedRole = localStorage.getItem('userRole');
        if (savedRole) return savedRole;
        
        const token = localStorage.getItem('jwt_token');
        if (!token) return 'STAFF';
        
        try {
            const payload = JSON.parse(atob(token.split('.')[1])); 
            return payload.role || payload.roles || (payload.authorities && payload.authorities[0]?.authority) || 'STAFF';
        } catch (e) {
            return 'STAFF';
        }
    };

    // Calculate admin status once on render
    const userRole = useMemo(() => getRealRole().toUpperCase(), []);
    const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(userRole);

    // --- Categorized & Role-Protected Report Definitions ---
    const reportCategories = useMemo(() => [
        {
            category: "Sales & Financial",
            icon: <FaMoneyCheckAlt className="me-2 text-primary" />,
            reports: [
                { id: "SALES_SUMMARY", adminOnly: false },
                { id: "SALE_DETAIL", adminOnly: false },
                { id: "UNPAID_ORDERS", adminOnly: false },
                { id: "PROFIT_BY_BRANCH", adminOnly: true } ,
            ]
        },
        {
            category: "Inventory & Stock",
            icon: <FaStore className="me-2 text-success" />,
            reports: [
                { id: "BRANCH_STOCK", adminOnly: false },
                { id: "LOW_STOCK", adminOnly: false },
                { id: "PRODUCT_MOVEMENT", adminOnly: false }
            ]
        },
        {
            category: "Purchases & Transfers",
            icon: <FaTruck className="me-2 text-warning" />,
            reports: [
                { id: "PURCHASE_SUMMARY", adminOnly: false },
                { id: "PURCHASE_DETAILS", adminOnly: false },
                { id: "STOCK_TRANSFERS", adminOnly: false },
                { id: "TRANSFER_DETAILS", adminOnly: false }
            ]
        },
        {
            category: "System Administration",
            icon: <FaUsers className="me-2 text-danger" />,
            reports: [
                { id: "USER_INFO", adminOnly: true } // Hidden from STAFF
            ]
        }
    ], []);

    // Filter categories based on the user's role
    const visibleCategories = useMemo(() => {
        return reportCategories.map(cat => ({
            ...cat,
            reports: cat.reports.filter(r => isAdmin || !r.adminOnly)
        })).filter(cat => cat.reports.length > 0);
    }, [reportCategories, isAdmin]);

    // Flat list of allowed report IDs for validation/filtering
    const allowedReportIds = useMemo(() => visibleCategories.flatMap(c => c.reports.map(r => r.id)), [visibleCategories]);

    // --- Generation State ---
    const [reportType, setReportType] = useState(allowedReportIds[0] || 'BRANCH_STOCK');
    const [filters, setFilters] = useState({ format: 'pdf', startDate: '', endDate: '' });

    useEffect(() => { loadHistory(); }, []);

    const loadHistory = async () => {
        setLoading(true);
        try {
            // If ADMIN, fetch all. If STAFF, fetch only their selected branch.
            const fetchBranchId = isAdmin ? '' : (currentBranchId || '');
            const data = await reportService.getAll(fetchBranchId);
            setReports(data);
        } catch(e) { console.error(e); } 
        finally { setLoading(false); }
    };

    const handleGenerate = async () => {
        const finalFilters = { ...filters };
        
        // SECURITY LOCK: Force Branch ID if the user is STAFF
        if (!isAdmin) {
            finalFilters.branchId = currentBranchId || '';
        } else {
            // Admin generates globally unless you add a branch selector UI later
            finalFilters.branchId = ''; 
        }

        setGenerating(true);
        try {
            await reportService.generate(userId, reportType, finalFilters);
            await loadHistory();
            setCurrentPage(1); 
            setSortConfig({ key: 'generatedAt', direction: 'desc' });
            alert(`✅ ${t('reports.successMsg', 'Report Created Successfully!')}`);
        } catch (e) { 
            alert(`❌ ${t('reports.errorMsg', 'Error generating report.')}`); 
        }
        finally { setGenerating(false); }
    };

    // --- Derived State: Search, Filter, Sort ---
    const processedReports = useMemo(() => {
        let result = [...reports];
        
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(r => 
                (r.reportType && r.reportType.toLowerCase().includes(lowerSearch)) || 
                (r.filePath && r.filePath.toLowerCase().includes(lowerSearch))
            );
        }
        
        if (filterType) {
            result = result.filter(r => r.reportType && r.reportType.includes(t(`reports.types.${filterType}`, filterType.replace(/_/g, ' '))));
        }
        
        if (filterFormat) {
            result = result.filter(r => r.filePath && r.filePath.endsWith(`.${filterFormat}`));
        }
        
        result.sort((a, b) => {
            let valA = a[sortConfig.key];
            let valB = b[sortConfig.key];
            
            if (sortConfig.key === 'format') {
                valA = a.filePath.split('.').pop();
                valB = b.filePath.split('.').pop();
            }
            
            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
        
        return result;
    }, [reports, searchTerm, filterType, filterFormat, sortConfig, t]);

    // --- Pagination ---
    const totalPages = Math.ceil(processedReports.length / itemsPerPage);
    const paginatedReports = processedReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handleSort = (key) => {
        let direction = 'desc';
        if (sortConfig.key === key && sortConfig.direction === 'desc') direction = 'asc';
        setSortConfig({ key, direction });
    };

    const renderSortIcon = (key) => {
        if (sortConfig.key !== key) return <FaSort className="text-muted ms-1" size={12}/>;
        return sortConfig.direction === 'asc' ? <FaSortUp className="text-primary ms-1" size={14}/> : <FaSortDown className="text-primary ms-1" size={14}/>;
    };

    return (
        <Container fluid className="py-4 px-xl-5 kh-kantumruy" style={{ backgroundColor: '#f4f6f9', minHeight: '100vh' }}>
            
            {/* Header Area */}
            <div className="mb-4">
                <h2 className="fw-bolder text-primary kh-moul mb-2 d-flex align-items-center fs-3 fs-md-2">
                    <FaChartLine className="me-3" />
                    {t('reports.pageTitle', 'Management Reports')}
                </h2>
                <p className="text-secondary fw-medium fs-6">{t('reports.pageSubtitle', 'Generate and download business insights in PDF or Excel format.')}</p>
            </div>

            <Row className="g-4">
                {/* --- LEFT: CONFIGURATION PANEL --- */}
                <Col lg={4}>
                    <Card className="border-0 shadow-sm rounded-4 overflow-hidden sticky-top" style={{ top: '20px', zIndex: 1 }}>
                        <div className="bg-primary bg-gradient p-3 text-white d-flex align-items-center justify-content-between">
                            <div className="d-flex align-items-center">
                                <FaCogs className="me-2 fs-5" />
                                <h5 className="mb-0 fw-bold kh-kantumruy">{t('reports.configTitle', 'Configure Report')}</h5>
                            </div>
                            <Badge bg={isAdmin ? 'danger' : 'light'} text={isAdmin ? 'light' : 'primary'} className="fw-bold px-2 py-1 border border-light rounded-pill">
                                {isAdmin ? 'ADMIN MODE' : 'STAFF MODE'}
                            </Badge>
                        </div>
                        
                        <Card.Body className="p-4 bg-white d-flex flex-column h-100">
                            
                            <Form.Label className="fw-bold text-dark small mb-2 text-uppercase">{t('reports.selectReportLabel', '1. Select Report Type')}</Form.Label>
                            
                            <div className="report-selection-container mb-4 pe-1" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                {visibleCategories.map((cat, idx) => (
                                    <div key={idx} className="mb-3">
                                        <div className="text-muted small fw-bold mb-2 d-flex align-items-center text-uppercase" style={{ letterSpacing: '0.5px' }}>
                                            {cat.icon} {t(`reports.category.${cat.category.replace(/ /g, '_')}`, cat.category)}
                                        </div>
                                        <div className="d-grid gap-2">
                                            {cat.reports.map(rep => (
                                                <div
                                                    key={rep.id}
                                                    className={`report-list-item p-2 rounded-3 border d-flex align-items-center ${reportType === rep.id ? 'active-report shadow-sm' : 'inactive-report'}`}
                                                    onClick={() => setReportType(rep.id)}
                                                >
                                                    <div className="fw-bold flex-grow-1" style={{ fontSize: '0.85rem' }}>
                                                        {t(`reports.types.${rep.id}`, rep.id.replace(/_/g, ' '))}
                                                    </div>
                                                    {reportType === rep.id && <Badge bg="white" text="primary" className="ms-2 shadow-sm px-2 py-1 rounded-pill">✓</Badge>}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Form.Label className="fw-bold text-dark small mb-2 border-top pt-3 w-100 text-uppercase">{t('reports.filterLabel', '2. Set Filters & Format')}</Form.Label>
                            
                            <Row className="mb-3 g-2">
                                <Col xs={6}>
                                    <div className="text-muted small mb-1"><FaRegCalendarAlt className="me-1"/> {t('reports.startDateLabel', 'Start Date')}</div>
                                    <Form.Control type="date" className="py-2 shadow-sm border-secondary-subtle small"
                                        value={filters.startDate} onChange={e => setFilters({...filters, startDate: e.target.value})} 
                                    />
                                </Col>
                                <Col xs={6}>
                                    <div className="text-muted small mb-1"><FaRegCalendarAlt className="me-1"/> {t('reports.endDateLabel', 'End Date')}</div>
                                    <Form.Control type="date" className="py-2 shadow-sm border-secondary-subtle small"
                                        value={filters.endDate} onChange={e => setFilters({...filters, endDate: e.target.value})} 
                                    />
                                </Col>
                            </Row>

                            <div className="d-flex gap-2 mb-4 mt-2">
                                <div 
                                    className={`format-card flex-fill text-center p-2 rounded-3 border shadow-sm ${filters.format === 'pdf' ? 'active-pdf' : 'inactive-format'}`}
                                    onClick={() => setFilters({...filters, format: 'pdf'})}
                                >
                                    <FaFilePdf className={`fs-4 mb-1 ${filters.format === 'pdf' ? 'text-danger' : 'text-muted'}`} />
                                    <div className="fw-bold" style={{ fontSize: '0.8rem' }}>PDF Document</div>
                                </div>
                                <div 
                                    className={`format-card flex-fill text-center p-2 rounded-3 border shadow-sm ${filters.format === 'xlsx' ? 'active-excel' : 'inactive-format'}`}
                                    onClick={() => setFilters({...filters, format: 'xlsx'})}
                                >
                                    <FaFileExcel className={`fs-4 mb-1 ${filters.format === 'xlsx' ? 'text-success' : 'text-muted'}`} />
                                    <div className="fw-bold" style={{ fontSize: '0.8rem' }}>Excel Data</div>
                                </div>
                            </div>

                            <Button variant="primary" className="w-100 py-3 rounded-pill fw-bold shadow hover-lift d-flex align-items-center justify-content-center mt-auto" 
                                onClick={handleGenerate} disabled={generating}
                            >
                                {generating ? <><Spinner size="sm" className="me-2"/> {t('reports.generatingBtn', 'Generating...')}</> : t('reports.generateBtn', 'GENERATE REPORT')}
                            </Button>
                        </Card.Body>
                    </Card>
                </Col>

                {/* --- RIGHT: HISTORY PANEL --- */}
                <Col lg={8}>
                    <Card className="border-0 shadow-sm rounded-4 h-100 overflow-hidden">
                        <div className="bg-white p-3 p-md-4 border-bottom">
                            <h5 className="fw-bold mb-3 text-dark d-flex align-items-center kh-kantumruy">
                                <FaHistory className="me-2 text-primary fs-4"/> 
                                {t('reports.historyTitle', 'Generated Reports History')}
                            </h5>
                            
                            <Row className="g-2">
                                <Col md={5}>
                                    <InputGroup className="shadow-sm rounded-3 overflow-hidden">
                                        <InputGroup.Text className="bg-white border-secondary-subtle text-muted"><FaSearch/></InputGroup.Text>
                                        <Form.Control 
                                            placeholder={t('reports.searchPlaceholder', 'Search reports...')}
                                            className="border-secondary-subtle border-start-0 ps-0"
                                            value={searchTerm}
                                            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col xs={6} md={4}>
                                    <InputGroup className="shadow-sm rounded-3 overflow-hidden">
                                        <InputGroup.Text className="bg-white border-secondary-subtle text-muted d-none d-sm-flex"><FaFilter/></InputGroup.Text>
                                        <Form.Select className="border-secondary-subtle text-muted" value={filterType} onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}>
                                            <option value="">{t('reports.filterAllTypes', 'All Report Types')}</option>
                                            {allowedReportIds.map(type => (
                                                <option key={type} value={type}>{t(`reports.types.${type}`, type.replace(/_/g, ' '))}</option>
                                            ))}
                                        </Form.Select>
                                    </InputGroup>
                                </Col>
                                <Col xs={6} md={3}>
                                    <Form.Select className="shadow-sm rounded-3 border-secondary-subtle text-muted" value={filterFormat} onChange={(e) => { setFilterFormat(e.target.value); setCurrentPage(1); }}>
                                        <option value="">{t('reports.filterAllFormats', 'All Formats')}</option>
                                        <option value="pdf">PDF Files</option>
                                        <option value="xlsx">Excel Files</option>
                                    </Form.Select>
                                </Col>
                            </Row>
                        </div>

                        <Card.Body className="p-0">
                            <Table hover responsive className="align-middle mb-0 custom-table text-nowrap">
                                <thead className="bg-light text-secondary" style={{ fontSize: '0.85rem' }}>
                                    <tr>
                                        <th className="ps-4 py-3 cursor-pointer border-bottom-0" onClick={() => handleSort('generatedAt')}>
                                            {t('reports.colDate', 'Date')} {renderSortIcon('generatedAt')}
                                        </th>
                                        <th className="cursor-pointer border-bottom-0" onClick={() => handleSort('reportType')}>
                                            {t('reports.colName', 'Report Name')} {renderSortIcon('reportType')}
                                        </th>
                                        <th className="cursor-pointer d-none d-sm-table-cell border-bottom-0" onClick={() => handleSort('format')}>
                                            {t('reports.colFormat', 'Format')} {renderSortIcon('format')}
                                        </th>
                                        <th className="text-center pe-4 border-bottom-0">{t('reports.colDownload', 'Download')}</th>
                                    </tr>
                                </thead>
                                <tbody className="border-top-0">
                                    {loading ? (
                                        <tr><td colSpan="4" className="text-center py-5"><Spinner animation="border" variant="primary"/></td></tr>
                                    ) : paginatedReports.length > 0 ? (
                                        paginatedReports.map(r => (
                                            <tr key={r.reportId} className="hover-row transition-all border-bottom">
                                                <td className="ps-4 py-3">
                                                    <div className="fw-bold text-dark">{new Date(r.generatedAt).toLocaleDateString('en-GB')}</div>
                                                    <small className="text-muted d-block">{new Date(r.generatedAt).toLocaleTimeString()}</small>
                                                </td>
                                                <td>
                                                    <div className="fw-bold text-primary text-wrap" style={{ minWidth: '150px' }}>{t(`reports.types.${r.reportType.replace(/ /g, '_').toUpperCase()}`, r.reportType)}</div>
                                                    <small className="text-muted text-truncate d-block" style={{ maxWidth: '200px' }}>{r.filePath.split('/').pop()}</small>
                                                    <Badge bg={r.filePath.endsWith('.pdf') ? 'danger' : 'success'} className="px-2 py-1 mt-1 rounded-pill fw-medium d-sm-none">
                                                        {r.filePath.endsWith('.pdf') ? 'PDF' : 'EXCEL'}
                                                    </Badge>
                                                </td>
                                                <td className="d-none d-sm-table-cell">
                                                    <Badge bg={r.filePath.endsWith('.pdf') ? 'danger' : 'success'} className="px-3 py-2 rounded-pill fw-medium shadow-sm d-flex align-items-center bg-opacity-10" style={{ width: 'fit-content' }}>
                                                        {r.filePath.endsWith('.pdf') ? <FaFilePdf className="me-2 fs-6 text-danger"/> : <FaFileExcel className="me-2 fs-6 text-success"/>}
                                                        <span className={r.filePath.endsWith('.pdf') ? 'text-danger' : 'text-success'}>
                                                            {r.filePath.endsWith('.pdf') ? 'PDF Document' : 'Excel Sheet'}
                                                        </span>
                                                    </Badge>
                                                </td>
                                                <td className="text-center pe-4">
                                                    <Button variant="light" className="rounded-circle shadow-sm border hover-lift d-flex align-items-center justify-content-center mx-auto text-primary" style={{ width: '40px', height: '40px' }} onClick={() => reportService.download(r.reportId, r.filePath.split('/').pop())}>
                                                        <FaDownload />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan="4" className="text-center py-5 text-muted">{t('reports.noReports', 'No reports generated yet.')}</td></tr>
                                    )}
                                </tbody>
                            </Table>

                            {totalPages > 1 && (
                                <div className="d-flex justify-content-center p-3 border-top bg-white">
                                    <Pagination className="mb-0 shadow-sm rounded-3">
                                        <Pagination.Prev disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)} />
                                        {[...Array(totalPages)].map((_, idx) => (
                                            <Pagination.Item key={idx + 1} active={idx + 1 === currentPage} onClick={() => setCurrentPage(idx + 1)}>
                                                {idx + 1}
                                            </Pagination.Item>
                                        ))}
                                        <Pagination.Next disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)} />
                                    </Pagination>
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&family=Moul&family=Kantumruy+Pro:wght@400;500;600;700&display=swap');
                .kh-moul { font-family: 'Moul', serif; letter-spacing: 0.5px; line-height: 1.5; }
                .kh-kantumruy { font-family: 'Kantumruy Pro', sans-serif; }
                
                /* Standard Card Utilities */
                .hover-lift { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s; }
                .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 8px 15px rgba(0,0,0,0.08) !important; }
                
                /* Custom Scrollbar for List Container */
                .report-selection-container::-webkit-scrollbar { width: 4px; }
                .report-selection-container::-webkit-scrollbar-track { background: #f8f9fa; border-radius: 4px; }
                .report-selection-container::-webkit-scrollbar-thumb { background: #dee2e6; border-radius: 4px; }
                .report-selection-container::-webkit-scrollbar-thumb:hover { background: #adb5bd; }

                /* Interactive List Item Styling */
                .report-list-item { 
                    cursor: pointer; 
                    transition: all 0.2s ease-in-out; 
                }
                .inactive-report { 
                    background-color: #fff; 
                    border-color: #dee2e6; 
                    color: #495057; 
                }
                .inactive-report:hover { 
                    background-color: #f8f9fa; 
                    border-color: #ced4da; 
                    color: #0d6efd;
                    transform: translateX(4px); 
                }
                .active-report { 
                    background-color: #0d6efd; 
                    border-color: #0d6efd; 
                    color: #fff; 
                    transform: translateX(6px); 
                }

                /* Format Card Selection */
                .format-card { transition: all 0.2s ease; cursor: pointer; }
                .inactive-format { background-color: #f8f9fa; border-color: #dee2e6; color: #6c757d; }
                .inactive-format:hover { background-color: #fff; border-color: #adb5bd; transform: translateY(-2px); box-shadow: 0 4px 8px rgba(0,0,0,0.05) !important; }
                .active-pdf { background-color: #fff5f5; border-color: #dc3545 !important; color: #dc3545; }
                .active-excel { background-color: #f0fdf4; border-color: #198754 !important; color: #198754; }
                
                /* Table Tweaks */
                .cursor-pointer { cursor: pointer; user-select: none; }
                .cursor-pointer:hover { background-color: #f8f9fa; }
                .custom-table th { font-weight: 600; letter-spacing: 0.5px; padding-top: 1rem; padding-bottom: 1rem; }
                .hover-row:hover { background-color: #f8faff !important; }
                .transition-all { transition: all 0.2s ease; }
            `}</style>
        </Container>
    );
};

export default Reports;