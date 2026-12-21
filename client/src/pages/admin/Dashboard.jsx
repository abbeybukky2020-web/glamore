import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Clock,
  MessageSquare,
  Package,
  RefreshCw,
  ShoppingBag,
  Star,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Loading';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/order/OrderStatus';
import { PageIntro, TableWrap, Th, Td } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { ORDER_STATUS_META } from '../../lib/constants';
import { cn, formatDate, formatNaira, formatNairaCompact } from '../../lib/utils';

const STATUS_COLORS = {
  pending_payment: '#D97706',
  processing: '#0284C7',
  shipped: '#C9A34E',
  delivered: '#059669',
  cancelled: '#DC2626',
};

function StatCard({ icon: Icon, label, value, hint, to, accent = 'gold' }) {
  const accents = {
    gold: 'bg-gold-50 text-gold-700',
    ink: 'bg-ink text-gold',
    green: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-600',
    amber: 'bg-amber-50 text-amber-700',
    blue: 'bg-sky-50 text-sky-700',
  };
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', accents[accent] || accents.gold)}>
          <Icon className="h-5 w-5" />
        </span>
        {to && (
          <ArrowUpRight className="h-4 w-4 text-ink-300 transition group-hover:text-gold-700" aria-hidden="true" />
        )}
      </div>
      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-1 break-words font-display text-[1.7rem] font-semibold leading-tight text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>}
    </>
  );
  const className =
    'group block rounded-2xl border border-line/80 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-lux';
  return to ? (
    <Link to={to} className={className}>
      {inner}
    </Link>
  ) : (
    <div className={className}>{inner}</div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-lux">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 text-sm font-bold text-ink">{formatNaira(point.revenue)}</p>
      <p className="text-xs text-muted">
        {point.orders} paid {point.orders === 1 ? 'order' : 'orders'}
      </p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-40 w-full rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[380px] w-full rounded-2xl" />
        <Skeleton className="h-[380px] w-full rounded-2xl" />
      </div>
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}

export default function AdminDashboard() {
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: adminApi.dashboard,
    refetchInterval: 60_000,
  });

  if (isLoading) return <DashboardSkeleton />;

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center">
        <h2 className="font-display text-2xl font-medium text-ink">We couldn&rsquo;t load the dashboard</h2>
        <p className="mt-2 text-sm text-muted">Check your connection and try again.</p>
        <Button variant="primary" className="mt-5" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4" /> Try again
        </Button>
      </div>
    );
  }

  const { stats, salesSeries = [], statusBreakdown = {}, recentOrders = [], topProducts = [], lowStock = [], lowStockThreshold } =
    data;

  const totalStatusOrders = Object.values(statusBreakdown).reduce((sum, value) => sum + value, 0);
  const statusData = Object.entries(statusBreakdown)
    .map(([status, count]) => ({ status, name: ORDER_STATUS_META[status]?.label || status, count }))
    .filter((entry) => entry.count > 0);
  const periodRevenue = salesSeries.reduce((sum, point) => sum + point.revenue, 0);
  const periodOrders = salesSeries.reduce((sum, point) => sum + point.orders, 0);

  return (
    <div className="space-y-6">
      <PageIntro
        title="Store overview"
        description="Live performance across sales, orders and inventory. Updates automatically as customers shop."
        actions={
          <>
            <Button variant="light" size="sm" onClick={() => refetch()} loading={isFetching}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
            <Button to="/admin/products/new" variant="primary" size="sm">
              <Package className="h-3.5 w-3.5" /> Add product
            </Button>
          </>
        }
      />

      {/* Primary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Wallet}
          label="Total revenue"
          value={formatNaira(stats.revenue)}
          hint={`From ${stats.paidOrders} paid ${stats.paidOrders === 1 ? 'order' : 'orders'}`}
          accent="ink"
        />
        <StatCard
          icon={ShoppingBag}
          label="Total orders"
          value={stats.totalOrders}
          hint={`${stats.pendingOrders} awaiting payment`}
          to="/admin/orders"
          accent="gold"
        />
        <StatCard
          icon={TrendingUp}
          label="Average order value"
          value={formatNaira(stats.averageOrderValue)}
          hint="Across paid orders"
          accent="green"
        />
        <StatCard
          icon={Users}
          label="Customers"
          value={stats.customers}
          hint="Registered shoppers"
          to="/admin/customers"
          accent="blue"
        />
      </div>

      {/* Secondary alerts */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Package}
          label="Products"
          value={stats.products}
          hint="In your catalogue"
          to="/admin/products"
          accent="gold"
        />
        <StatCard
          icon={Clock}
          label="Awaiting payment"
          value={stats.pendingOrders}
          hint="Reserved stock until paid or expired"
          to="/admin/orders?status=pending_payment"
          accent="amber"
        />
        <StatCard
          icon={Star}
          label="Pending reviews"
          value={stats.pendingReviews}
          hint="Waiting for moderation"
          to="/admin/reviews?status=pending"
          accent="gold"
        />
        <StatCard
          icon={MessageSquare}
          label="Unread messages"
          value={stats.unreadMessages}
          hint="From the contact form"
          to="/admin/messages"
          accent="blue"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card-lux p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-700">Last 14 days</p>
              <h3 className="mt-1 font-display text-xl font-semibold text-ink">Sales performance</h3>
              <p className="mt-1 text-xs text-muted">
                Paid orders only · {formatNaira(periodRevenue)} from {periodOrders} {periodOrders === 1 ? 'order' : 'orders'}
              </p>
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gold-50 text-gold-700">
              <BarChart3 className="h-5 w-5" />
            </span>
          </div>

          <div className="mt-5 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C9A34E" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#C9A34E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#E9E0D2" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#7A7065' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E9E0D2' }}
                  interval="preserveStartEnd"
                  minTickGap={18}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#7A7065' }}
                  tickLine={false}
                  axisLine={false}
                  width={58}
                  tickFormatter={(value) => formatNairaCompact(value)}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#C9A34E', strokeDasharray: '4 4' }} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#A8853A"
                  strokeWidth={2.5}
                  fill="url(#revenueGradient)"
                  activeDot={{ r: 5, fill: '#171717', stroke: '#C9A34E', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card-lux flex flex-col p-5 sm:p-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-700">All time</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-ink">Order status</h3>
            <p className="mt-1 text-xs text-muted">{totalStatusOrders} orders in total</p>
          </div>

          {statusData.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-cream text-gold-600">
                <ShoppingBag className="h-6 w-6" />
              </span>
              <p className="mt-4 text-sm font-semibold text-ink">No orders yet</p>
              <p className="mt-1 text-xs text-muted">Status breakdown will appear as orders come in.</p>
            </div>
          ) : (
            <>
              <div className="relative mx-auto mt-3 h-[190px] w-full max-w-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#7A7065'} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [`${value} orders`, name]}
                      contentStyle={{ borderRadius: 12, border: '1px solid #E9E0D2', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-semibold text-ink">{totalStatusOrders}</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Orders</span>
                </div>
              </div>

              <ul className="mt-4 space-y-2">
                {statusData.map((entry) => (
                  <li key={entry.status}>
                    <Link
                      to={`/admin/orders?status=${entry.status}`}
                      className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-sm transition hover:bg-cream"
                    >
                      <span className="inline-flex items-center gap-2.5 font-semibold text-ink-600">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: STATUS_COLORS[entry.status] || '#7A7065' }}
                        />
                        {entry.name}
                      </span>
                      <span className="font-bold text-ink">
                        {entry.count}
                        <span className="ml-1.5 text-xs font-medium text-muted">
                          {totalStatusOrders ? `${Math.round((entry.count / totalStatusOrders) * 100)}%` : ''}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {/* Recent orders */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-display text-xl font-semibold text-ink">Recent orders</h3>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-700 underline-offset-4 hover:underline"
          >
            View all orders <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center">
            <p className="text-sm font-semibold text-ink">No orders yet</p>
            <p className="mt-1 text-xs text-muted">New orders will show up here in real time.</p>
          </div>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Date</Th>
                <Th>Payment</Th>
                <Th>Status</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr key={order.id} className="transition hover:bg-cream/40">
                  <Td>
                    <Link to={`/admin/orders/${order.id}`} className="font-bold text-ink transition hover:text-gold-700">
                      {order.orderNumber}
                    </Link>
                  </Td>
                  <Td>
                    <p className="font-semibold text-ink">{order.shippingAddress.fullName}</p>
                    <p className="text-xs text-muted">{order.shippingAddress.email}</p>
                  </Td>
                  <Td className="whitespace-nowrap text-xs">{formatDate(order.createdAt)}</Td>
                  <Td>
                    <PaymentStatusBadge status={order.payment.status} />
                  </Td>
                  <Td>
                    <OrderStatusBadge status={order.status} />
                  </Td>
                  <Td className="whitespace-nowrap text-right font-bold text-ink">{formatNaira(order.total)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </section>

      {/* Top products + low stock */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-lux p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-ink">Best sellers</h3>
            <Link to="/admin/products?sort=popular" className="text-xs font-bold text-gold-700 underline-offset-4 hover:underline">
              All products
            </Link>
          </div>
          {topProducts.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Products will appear here once you add them.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line/70">
              {topProducts.map((product, index) => (
                <li key={product.id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                  <span className="w-5 shrink-0 font-display text-lg font-semibold text-ink-300">{index + 1}</span>
                  <Link
                    to={`/admin/products/${product.id}`}
                    className="block h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-cream ring-1 ring-line/70"
                  >
                    {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover" /> : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/admin/products/${product.id}`}
                      className="line-clamp-1 text-sm font-bold text-ink transition hover:text-gold-700"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted">{formatNaira(product.price)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-ink">{product.soldCount} sold</p>
                    <p className="text-[11px] text-muted">{product.totalStock} in stock</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card-lux p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-semibold text-ink">Inventory alerts</h3>
              <p className="mt-0.5 text-xs text-muted">
                Variants with {lowStockThreshold ?? 5} or fewer units remaining
              </p>
            </div>
            {stats.lowStockCount > 0 && <Badge tone={lowStock.some((item) => item.stock === 0) ? 'red' : 'amber'}>{stats.lowStockCount} low</Badge>}
          </div>
          {lowStock.length === 0 ? (
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
              <Package className="h-5 w-5 shrink-0 text-emerald-600" />
              <p>All variants are well stocked. Nothing to restock right now.</p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line/70">
              {lowStock.map((item) => (
                <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                  <Link
                    to={`/admin/products/${item.productId}`}
                    className="block h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-cream ring-1 ring-line/70"
                  >
                    {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/admin/products/${item.productId}`}
                      className="line-clamp-1 text-sm font-bold text-ink transition hover:text-gold-700"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted">Variant: {item.variantLabel}</p>
                  </div>
                  <Badge tone={item.stock === 0 ? 'red' : 'amber'} className="shrink-0">
                    {item.stock === 0 ? (
                      <>
                        <AlertTriangle className="h-3 w-3" /> Out of stock
                      </>
                    ) : (
                      `${item.stock} left`
                    )}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          {stats.lowStockCount > lowStock.length && (
            <Link
              to="/admin/products?status=low-stock"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-gold-700 underline-offset-4 hover:underline"
            >
              View all {stats.lowStockCount} low-stock variants <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
