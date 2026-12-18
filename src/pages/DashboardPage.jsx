
import React, {
    useCallback,
    useEffect,
    useMemo,
    useState
} from 'react';

import { useNavigate } from 'react-router-dom';

import {
    Sun,
    CalendarDays,
    CreditCard,
    History,
    LogOut,
    RefreshCw,
    ShieldCheck,
    MapPin,
    BatteryCharging,
    Zap,
    Bell,
    CheckCircle2,
    Smartphone,
    WalletCards
} from 'lucide-react';

import api, { errorMessage } from '../api';
import Brand from '../components/Brand';

import './DashboardPage.css';

const money = (paise) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format((Number(paise) || 0) / 100);

const date = (value) =>
    value
        ? new Date(value).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
        : 'Not scheduled';

function loadRazorpay() {
    return new Promise((resolve, reject) => {
        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const existing = document.querySelector('script[data-razorpay]');
        if (existing) existing.remove();

        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.dataset.razorpay = 'true';

        script.onload = () => resolve(true);
        script.onerror = () =>
            reject(new Error('Could not load Razorpay checkout. Check your internet connection and ad-blocker.'));

        document.body.appendChild(script);
    });
}

export default function DashboardPage() {
    const navigate = useNavigate();

    const [customer, setCustomer] = useState(null);
    const [payments, setPayments] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [paying, setPaying] = useState(false);

    const [notice, setNotice] = useState('');
    const [activeTab, setActiveTab] = useState('overview');

    // LOGOUT FUNCTION
    const logout = useCallback(() => {
        // Remove authentication token
        localStorage.removeItem('hptc_token');
        localStorage.removeItem('hptc_customer');

        // Clear dashboard data
        setCustomer(null);
        setPayments([]);

        // Redirect to login page
        navigate('/login', {
            replace: true
        });
    }, [navigate]);

    // LOAD CUSTOMER AND PAYMENT DATA
    const load = useCallback(
        async (showLoader = false) => {
            if (!localStorage.getItem('hptc_token')) {
                logout();
                return;
            }

            if (showLoader) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            try {
                const [customerRes, paymentRes] = await Promise.all([
                    api.get('/customers/me'),
                    api.get('/payments/history')
                ]);

                setCustomer(customerRes.data.customer);

                setPayments(
                    Array.isArray(paymentRes.data)
                        ? paymentRes.data
                        : paymentRes.data.payments || []
                );

                setNotice('');

            } catch (error) {
                if (error.response?.status === 401) {
                    logout();
                    return;
                }

                setNotice(errorMessage(error, 'Unable to load your account. Please retry.'));

            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [logout]
    );

    useEffect(() => {
        load();
    }, [load]);

    const plan = customer?.plan || {};
    const light = customer?.light || {};

    const annualDue = !plan.annualPaid;
    const nextDue = plan.nextDueDate;

    const isMonthlyDue =
        !nextDue || new Date(nextDue) <= new Date();

    const paidTotal = useMemo(
        () =>
            payments
                .filter((payment) => payment.status === 'PAID')
                .reduce(
                    (sum, payment) =>
                        sum + Number(payment.amount || 0),
                    0
                ),
        [payments]
    );

    // RAZORPAY PAYMENT
    async function payNow() {
        if (paying) return;

        setPaying(true);
        setNotice('');

        try {
            const { data: order } = await api.post(
                '/payments/create-order',
                {
                    purpose: annualDue ? 'ANNUAL' : 'MONTHLY'
                }
            );

            await loadRazorpay();
            if (!window.Razorpay) throw new Error('Razorpay checkout is not available.');

            const checkout = new window.Razorpay({
                key: order.keyId,
                amount: order.amount,
                currency: order.currency || 'INR',

                name: 'HPTC Solar Customer Portal',

                description: annualDue
                    ? 'First-year advance payment'
                    : 'Monthly solar service payment',

                order_id: order.orderId,

                prefill: {
                    name: order.customer?.name || customer.name,
                    contact: order.customer?.mobile || customer.mobile,
                    ...(order.customer?.email ? { email: order.customer.email } : {})
                },

                theme: {
                    color: '#0876d1'
                },

                handler: async (response) => {
                    try {
                        await api.post('/payments/verify', response);

                        setNotice(
                            'Payment verified successfully. Thank you!'
                        );

                        setActiveTab('history');

                        await load(true);

                    } catch (error) {
                        setNotice(errorMessage(error,
                            'Payment verification is pending. Refresh your payment history shortly.'));

                    } finally {
                        setPaying(false);
                    }
                },

                modal: {
                    ondismiss: () => setPaying(false)
                }
            });

            checkout.on('payment.failed', (response) => {
                setNotice(
                    response.error?.description ||
                    'Payment failed. Please try again.'
                );

                setPaying(false);
            });

            checkout.open();

        } catch (error) {
            setNotice(errorMessage(error, error.message || 'Unable to start payment.'));

            setPaying(false);
        }
    }

    // LOADING
    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="loading-mark">
                    <Sun size={28} />
                </div>

                <p>Loading your HPTC account...</p>
            </div>
        );
    }

    // CUSTOMER NOT FOUND
    if (!customer) {
        return (
            <div className="dashboard-loading">
                <p>{notice || 'Customer account unavailable.'}</p>

                <button
                    className="primary-btn"
                    onClick={() => load()}
                >
                    Retry
                </button>

                <button
                    className="text-action"
                    onClick={logout}
                >
                    Logout
                </button>
            </div>
        );
    }

    return (
        <div className="dashboard-shell">

            {/* HEADER */}
            <header className="dashboard-topbar">
                <div className="topbar-inner">

                    <Brand />

                    <div className="topbar-user">

                        <div className="user-avatar">
                            {customer.name?.charAt(0)?.toUpperCase() || 'C'}
                        </div>

                        <div className="user-meta">
                            <strong>{customer.name}</strong>
                            <span>+91 {customer.mobile}</span>
                        </div>

                        {/* LOGOUT BUTTON */}
                        <button
                            type="button"
                            className="logout-action"
                            onClick={logout}
                        >
                            <LogOut size={17} />
                            <span>Logout</span>
                        </button>

                    </div>
                </div>
            </header>

            {/* MAIN CONTENT */}
            <main className="dashboard-main">

                {/* WELCOME */}
                <div className="welcome-row">

                    <div>
                        <div className="section-kicker">
                            CUSTOMER PORTAL
                        </div>

                        <h1>Good day, {customer.name}</h1>

                        <p>
                            Here's an overview of your solar street light account.
                        </p>
                    </div>

                    <button
                        className="refresh-action"
                        onClick={() => load(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? 'spin' : ''}
                        />

                        <span>Refresh</span>
                    </button>

                </div>

                {/* NOTIFICATION */}
                {notice && (
                    <div className="dashboard-notice" role="status">
                        <span>{notice}</span>

                        <button
                            onClick={() => setNotice('')}
                            aria-label="Dismiss"
                        >
                            ×
                        </button>
                    </div>
                )}

                {/* TABS */}
                <div className="dashboard-tabs">

                    <button
                        className={activeTab === 'overview' ? 'active' : ''}
                        onClick={() => setActiveTab('overview')}
                    >
                        <Sun size={17} />
                        Overview
                    </button>

                    <button
                        className={activeTab === 'history' ? 'active' : ''}
                        onClick={() => setActiveTab('history')}
                    >
                        <History size={17} />
                        Payment history
                    </button>

                </div>

                {activeTab === 'overview' ? (
                    <>

                        {/* SUMMARY CARDS */}
                        <section className="summary-cards">

                            <article className="summary-card">
                                <div className="summary-icon green">
                                    <WalletCards size={20} />
                                </div>

                                <span>Total paid</span>
                                <strong>{money(paidTotal)}</strong>
                                <small>Successful payments</small>
                            </article>

                            <article className="summary-card">
                                <div className="summary-icon amber">
                                    <CalendarDays size={20} />
                                </div>

                                <span>Next payment</span>

                                <strong className="summary-date">
                                    {annualDue
                                        ? 'First-year advance'
                                        : date(nextDue)}
                                </strong>

                                <small>
                                    {annualDue
                                        ? 'Complete to activate monthly plan'
                                        : `${money(20000)} monthly payment`}
                                </small>
                            </article>

                            <article className="summary-card">
                                <div className="summary-icon blue">
                                    <CreditCard size={20} />
                                </div>

                                <span>Payment status</span>

                                <strong className="summary-status">
                                    {annualDue
                                        ? 'Advance due'
                                        : isMonthlyDue
                                            ? 'Payment due'
                                            : 'Up to date'}
                                </strong>

                                <small>
                                    {annualDue
                                        ? '₹2,400 first-year payment'
                                        : isMonthlyDue
                                            ? 'Monthly payment is due'
                                            : 'No payment due today'}
                                </small>
                            </article>

                        </section>

                        {/* DASHBOARD GRID */}
                        <div className="dashboard-grid">

                            {/* INSTALLATION DETAILS */}
                            <section className="panel light-panel">

                                <div className="panel-heading">

                                    <div>
                                        <div className="section-kicker">
                                            YOUR INSTALLATION
                                        </div>

                                        <h2>Solar street light details</h2>
                                    </div>

                                    <div className="panel-icon">
                                        <Sun size={22} />
                                    </div>

                                </div>

                                <div className="light-id">
                                    {light.lightId || 'HPTC Solar Street Light'}
                                </div>

                                <div className="spec-grid">

                                    <div className="spec-item">
                                        <span>Light model</span>
                                        <strong>
                                            {light.model || 'HPTC Solar LED Street Light'}
                                        </strong>
                                    </div>

                                    <div className="spec-item">
                                        <span>Wattage</span>
                                        <strong>
                                            <Zap size={14} />
                                            {light.wattage || '—'}
                                        </strong>
                                    </div>

                                    <div className="spec-item">
                                        <span>Solar panel</span>
                                        <strong>{light.panel || '—'}</strong>
                                    </div>

                                    <div className="spec-item">
                                        <span>Battery</span>
                                        <strong>
                                            <BatteryCharging size={14} />
                                            {light.battery || '—'}
                                        </strong>
                                    </div>

                                    <div className="spec-item">
                                        <span>Installation date</span>
                                        <strong>{date(light.installationDate)}</strong>
                                    </div>

                                    <div className="spec-item">
                                        <span>Installation location</span>
                                        <strong>
                                            <MapPin size={14} />
                                            {light.location || customer.address || '—'}
                                        </strong>
                                    </div>

                                </div>
                            </section>

                            {/* PAYMENT */}
                            <section className="panel payment-panel">

                                <div className="section-kicker">
                                    PAYMENT
                                </div>

                                <h2>
                                    {annualDue
                                        ? 'First-year advance'
                                        : 'Monthly service payment'}
                                </h2>

                                <p className="panel-description">
                                    {annualDue
                                        ? 'Your first-year advance payment is required to start your monthly payment cycle.'
                                        : 'Your monthly solar street light service payment.'}
                                </p>

                                <div className="due-amount">
                                    {annualDue ? '₹2,400' : '₹200'}
                                    <span>
                                        {annualDue ? ' / first year' : ' / month'}
                                    </span>
                                </div>

                                <div className="payment-meta">
                                    <span>Amount payable</span>
                                    <strong>
                                        {annualDue ? '₹2,400' : '₹200'}
                                    </strong>
                                </div>

                                <div className="payment-meta">
                                    <span>Due date</span>
                                    <strong>
                                        {annualDue
                                            ? 'On account activation'
                                            : date(nextDue)}
                                    </strong>
                                </div>

                                <button
                                    className="primary-btn full-width pay-button"
                                    onClick={payNow}
                                    disabled={
                                        paying || (!annualDue && !isMonthlyDue)
                                    }
                                >
                                    {paying
                                        ? 'Opening secure checkout...'
                                        : (
                                            <>
                                                <CreditCard size={17} />
                                                Pay securely
                                            </>
                                        )}
                                </button>

                                <div className="secure-note">
                                    <ShieldCheck size={15} />
                                    Secure payment powered by Razorpay
                                </div>

                                <div className="payment-methods">
                                    <span>UPI</span>
                                    <span>Cards</span>
                                    <span>Netbanking</span>
                                    <span>Wallets</span>
                                </div>

                            </section>

                        </div>

                        {/* REMINDER */}
                        <section className="panel reminder-panel">

                            <div className="reminder-icon">
                                <Bell size={21} />
                            </div>

                            <div className="reminder-copy">
                                <h3>Monthly payment reminders</h3>

                                <p>
                                    We'll send a gentle reminder to your registered
                                    email on the 1st of the month when a
                                    payment is due.
                                </p>

                                <small>
                                    Reminder schedule: 1st of every month ·{' '}
                                    {customer.email || `+91 ${customer.mobile}`}
                                </small>
                            </div>

                            <span className="reminder-pill">
                                <CheckCircle2 size={14} />
                                Scheduled
                            </span>

                        </section>

                        {/* UPI OPTIONS */}
                        <section className="panel qr-panel">

                            <div>
                                <div className="section-kicker">
                                    PAYMENT OPTIONS
                                </div>

                                <h3>Pay using your preferred UPI app</h3>

                                <p>
                                    Google Pay, PhonePe and other UPI apps are available
                                    through the secure checkout when supported by your
                                    payment method.
                                </p>

                                <div className="upi-brands">
                                    <span>Google Pay</span>
                                    <span>PhonePe</span>
                                    <span>BHIM / UPI</span>
                                </div>
                            </div>

                            {import.meta.env.VITE_HPTC_UPI_QR_URL ? (
                                <img
                                    className="upi-qr"
                                    src={import.meta.env.VITE_HPTC_UPI_QR_URL}
                                    alt="HPTC UPI payment QR code"
                                />
                            ) : (
                                <div className="qr-not-configured">
                                    <Smartphone size={25} />
                                    <strong>HPTC QR code</strong>

                                    <small>
                                        Add the approved QR image URL in the client
                                        environment settings.
                                    </small>
                                </div>
                            )}

                        </section>

                    </>
                ) : (

                    /* PAYMENT HISTORY */
                    <section className="panel history-panel">

                        <div className="panel-heading">

                            <div>
                                <div className="section-kicker">
                                    TRANSACTION RECORDS
                                </div>

                                <h2>Payment history</h2>

                                <p className="panel-description">
                                    A record of payments associated with your account.
                                </p>
                            </div>

                            <span className="record-count">
                                {payments.length} records
                            </span>

                        </div>

                        {payments.length ? (
                            <div className="table-scroll">

                                <table className="payment-table">

                                    <thead>
                                        <tr>
                                            <th>Payment</th>
                                            <th>Date</th>
                                            <th>Amount</th>
                                            <th>Method</th>
                                            <th>Transaction ID</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {payments.map((payment) => (
                                            <tr key={payment._id}>

                                                <td>
                                                    {payment.purpose === 'ANNUAL'
                                                        ? 'First-year advance'
                                                        : 'Monthly payment'}
                                                </td>

                                                <td>
                                                    {date(payment.paidAt || payment.createdAt)}
                                                </td>

                                                <td>{money(payment.amount)}</td>

                                                <td>{payment.method || '—'}</td>

                                                <td className="transaction-id">
                                                    {payment.razorpayPaymentId ||
                                                        payment.razorpayOrderId ||
                                                        '—'}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`payment-badge ${String(
                                                            payment.status
                                                        ).toLowerCase()}`}
                                                    >
                                                        {payment.status}
                                                    </span>
                                                </td>

                                            </tr>
                                        ))}
                                    </tbody>

                                </table>

                            </div>
                        ) : (
                            <div className="empty-history">
                                <History size={32} />
                                <strong>No payment records yet</strong>
                                <span>
                                    Your completed payments will appear here.
                                </span>
                            </div>
                        )}

                    </section>
                )}

                {/* FOOTER */}
                <footer className="dashboard-footer">
                    © {new Date().getFullYear()} HPTC Solar Customer Portal
                    <span>·</span>
                    <ShieldCheck size={13} />
                    Secure customer access
                </footer>

            </main>
        </div>
    );
}
