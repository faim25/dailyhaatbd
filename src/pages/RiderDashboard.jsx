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

function getOrderTotal(order) {
  return (
    Number(order.subtotal || 0) +
    Number(order.delivery_fee || 0) -
    Number(order.discount_amount || 0)
  );
}

export default function RiderDashboard() {
  const { user, profile, role, signOut } = useAuth();

  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("active");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAssignedOrders() {
      if (!user?.id) {
        setOrders([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setNotice("");

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("rider_id", user.id)
        .order("delivery_date", { ascending: false });

      if (!active) return;

      if (error) {
        setNotice(`অ্যাসাইনড অর্ডার লোড হয়নি: ${error.message}`);
        setOrders([]);
      } else {
        setOrders(data ?? []);
      }

      setLoading(false);
    }

    loadAssignedOrders();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === "active") {
        return o.order_status !== "delivered" && o.order_status !== "cancelled";
      }
      if (filter === "delivered") {
        return o.order_status === "delivered";
      }
      return true;
    });
  }, [orders, filter]);

  async function handleStatusUpdate(orderId, nextStatus) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, order_status: nextStatus } : o
      )
    );

    const { error } = await supabase
      .from("orders")
      .update({ order_status: nextStatus })
      .eq("id", orderId)
      .eq("rider_id", user.id);

    if (error) {
      setNotice(`স্ট্যাটাস আপডেট করা যায়নি: ${error.message}`);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              DailyHaatBD — Rider Queue
            </h1>
            <p className="text-xs text-slate-500">
              রাজশাহী সিটি করপোরেশন · আপনার অ্যাসাইনড ডেলিভারি তালিকা
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold">
                {profile?.full_name || "Rider"}
              </p>
              <p className="text-xs text-slate-500">
                {user?.email} · <span className="uppercase">{role || "rider"}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              লগআউট
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        {notice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {notice}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: "active", label: "চলমান ডেলিভারি" },
            { id: "delivered", label: "ডেলিভার্ড" },
            { id: "all", label: "সব অর্ডার" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium ${
                filter === tab.id
                  ? "bg-emerald-600 text-white"
                  : "bg-white text-slate-700 border border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            অ্যাসাইনড অর্ডার লোড হচ্ছে...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            এই ফিল্টারে কোনো অ্যাসাইনড অর্ডার নেই।
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-900">
                      {order.order_number || order.id}
                    </p>
                    <p className="text-xs text-slate-500">
                      {order.delivery_date || "—"} · {order.delivery_slot || "—"} · ব্যাগ:{" "}
                      {order.bag_count ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      পেমেন্ট: <span className="uppercase">{order.payment_method || "—"}</span> (
                      {order.payment_status || "—"}) · মোট: ৳
                      {getOrderTotal(order).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                        STATUS_BADGES[order.order_status] ||
                        "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {order.order_status || "pending"}
                    </span>

                    {order.order_status !== "delivered" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(
                            order.id,
                            order.order_status === "out_for_delivery"
                              ? "delivered"
                              : "out_for_delivery"
                          )
                        }
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        {order.order_status === "out_for_delivery"
                          ? "Delivered মার্ক করুন"
                          : "Out for Delivery"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}