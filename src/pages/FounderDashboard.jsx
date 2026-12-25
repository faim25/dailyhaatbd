import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

const STATUS_BADGES = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  packed: "bg-sky-100 text-sky-800 border-sky-200",
  out_for_delivery: "bg-indigo-100 text-indigo-800 border-indigo-200",
  delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-100 text-rose-800 border-rose-200",
};

const FALLBACK_ORDERS = [
  {
    id: "sample-1",
    order_number: "DH-1041",
    delivery_mode: "instant",
    order_status: "pending",
    pack_status: "pending",
    delivery_date: "2026-12-25",
    delivery_slot: "1-Hour Express",
    subtotal: 600,
    delivery_fee: 40,
    discount_amount: 0,
    bag_count: 1,
    payment_method: "cod",
    payment_status: "pending",
  },
  {
    id: "sample-2",
    order_number: "DH-1042",
    delivery_mode: "preorder",
    order_status: "packed",
    pack_status: "packed",
    delivery_date: "2026-12-26",
    delivery_slot: "Morning (7 AM - 9 AM)",
    subtotal: 1120,
    delivery_fee: 0,
    discount_amount: 0,
    bag_count: 2,
    payment_method: "bkash",
    payment_status: "paid",
  },
];

function getOrderTotal(order) {
  return (
    Number(order.subtotal || 0) +
    Number(order.delivery_fee || 0) -
    Number(order.discount_amount || 0)
  );
}

export default function FounderDashboard() {
  const { user, profile, role, signOut } = useAuth();

  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [slipOrder, setSlipOrder] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setNotice("");

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("delivery_date", { ascending: false })
        .limit(50);

      if (!active) return;

      if (error) {
        setOrders(FALLBACK_ORDERS);
        setNotice(`ডেটাবেস থেকে অর্ডার লোড হয়নি (${error.message})। স্যাম্পল ডেটা দেখানো হচ্ছে।`);
      } else if (!data || data.length === 0) {
        setOrders([]);
        setNotice("public.orders টেবিলে বর্তমানে কোনো অর্ডার নেই।");
      } else {
        setOrders(data);
      }

      setLoading(false);
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const preorders = orders.filter((o) =>
      String(o.delivery_mode || "").toLowerCase().includes("pre")
    );
    const instant = orders.filter(
      (o) => !String(o.delivery_mode || "").toLowerCase().includes("pre")
    );
    const delivered = orders.filter((o) => o.order_status === "delivered");
    const revenue = orders
      .filter((o) => o.order_status !== "cancelled")
      .reduce((sum, o) => sum + getOrderTotal(o), 0);

    return {
      total: orders.length,
      preorders: preorders.length,
      instant: instant.length,
      delivered: delivered.length,
      revenue,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const mode = String(order.delivery_mode || "").toLowerCase();
      const matchesTab =
        activeTab === "all" ||
        (activeTab === "preorder" && mode.includes("pre")) ||
        (activeTab === "instant" && !mode.includes("pre"));

      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        String(order.order_number || order.id).toLowerCase().includes(q) ||
        String(order.delivery_slot || "").toLowerCase().includes(q) ||
        String(order.payment_method || "").toLowerCase().includes(q);

      return matchesTab && matchesQuery;
    });
  }, [orders, activeTab, search]);

  async function handleStatusChange(orderId, nextStatus) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, order_status: nextStatus } : o
      )
    );

    const { error } = await supabase
      .from("orders")
      .update({ order_status: nextStatus })
      .eq("id", orderId);

    if (error) {
      setNotice(`স্ট্যাটাস সেভ করা যায়নি: ${error.message}`);
    }
  }

  function handlePrintSlip(order) {
    setSlipOrder(order);
    setTimeout(() => window.print(), 120);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
                DH
              </span>
              <h1 className="text-lg font-bold tracking-tight">
                DailyHaatBD — Founder Command
              </h1>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              রাজশাহী সিটি করপোরেশন · ১১:০০ PM প্রি-অর্ডার কাট-অফ · ১-ঘণ্টা ইনস্ট্যান্ট কিউ
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold">
                {profile?.full_name || "Founder"}
              </p>
              <p className="text-xs text-slate-500">
                {user?.email} · <span className="uppercase">{role || profile?.role || "founder"}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              লগআউট
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 print:hidden">
        {notice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {notice}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard label="মোট অর্ডার" value={stats.total} />
          <StatCard label="প্রি-অর্ডার (১১ PM)" value={stats.preorders} />
          <StatCard label="১-ঘণ্টা ইনস্ট্যান্ট" value={stats.instant} />
          <StatCard label="ডেলিভার্ড" value={stats.delivered} />
          <StatCard label="মোট মূল্য" value={`৳${stats.revenue.toLocaleString()}`} />
        </section>

        {/* Controls */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "সব অর্ডার" },
              { id: "preorder", label: "প্রি-অর্ডার কিউ" },
              { id: "instant", label: "ইনস্ট্যান্ট ডেলিভারি" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="অর্ডার নম্বর, স্লট বা পেমেন্ট খুঁজুন..."
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600 sm:w-72"
          />
        </section>

        {/* Orders Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">অর্ডার নম্বর</th>
                  <th className="px-4 py-3">ডেলিভারি স্লট ও তারিখ</th>
                  <th className="px-4 py-3">ধরন</th>
                  <th className="px-4 py-3">পেমেন্ট</th>
                  <th className="px-4 py-3">স্ট্যাটাস</th>
                  <th className="px-4 py-3 text-right">মোট টাকা</th>
                  <th className="px-4 py-3 text-right">স্লিপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      ডিসপ্যাচ কিউ লোড হচ্ছে...
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      কোনো অর্ডার পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {order.order_number || order.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {order.delivery_slot || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.delivery_date || "—"} · ব্যাগ: {order.bag_count ?? 0}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                          {order.delivery_mode || "instant"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium uppercase text-slate-700">
                          {order.payment_method || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.payment_status || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={order.order_status || "pending"}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                            STATUS_BADGES[order.order_status] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <option value="pending">Pending</option>
                          <option value="packed">Packed</option>
                          <option value="out_for_delivery">Out for Delivery</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        ৳{getOrderTotal(order).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handlePrintSlip(order)}
                          className="rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                        >
                          Print A4
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Single-Page A4 Printable Packing Slip */}
      {slipOrder && (
        <section className="hidden bg-white p-8 text-slate-900 print:block">
          <div className="mx-auto max-w-[210mm] border border-slate-400 p-6">
            <div className="flex items-start justify-between border-b border-slate-300 pb-4">
              <div>
                <h2 className="text-2xl font-bold">DailyHaatBD</h2>
                <p className="text-sm text-slate-600">
                  ডিসপ্যাচ প্যাকিং স্লিপ · রাজশাহী সিটি করপোরেশন
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="font-mono font-bold">
                  অর্ডার #{slipOrder.order_number || slipOrder.id}
                </p>
                <p className="capitalize">মোড: {slipOrder.delivery_mode || "instant"}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold">ডেলিভারি তথ্য</p>
                <p>তারিখ: {slipOrder.delivery_date || "—"}</p>
                <p>স্লট: {slipOrder.delivery_slot || "—"}</p>
                <p>ব্যাগ সংখ্যা: {slipOrder.bag_count ?? 0}</p>
              </div>
              <div>
                <p className="font-semibold">পেমেন্ট তথ্য</p>
                <p className="uppercase">পদ্ধতি: {slipOrder.payment_method || "—"}</p>
                <p>অবস্থা: {slipOrder.payment_status || "—"}</p>
              </div>
            </div>

            <div className="mt-6 space-y-1 border-t border-slate-300 pt-4 text-sm">
              <div className="flex justify-between">
                <span>সাবটোটাল</span>
                <span>৳{Number(slipOrder.subtotal || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>ডেলিভারি ফি</span>
                <span>৳{Number(slipOrder.delivery_fee || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>ডিসকাউন্ট</span>
                <span>-৳{Number(slipOrder.discount_amount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold">
                <span>সর্বমোট</span>
                <span>৳{getOrderTotal(slipOrder).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}