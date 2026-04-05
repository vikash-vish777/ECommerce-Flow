import { useLocation } from "wouter";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminListOrders,
  useAdminUpdateOrderStatus,
  getAdminListOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  shipped: "bg-purple-100 text-purple-800 border-purple-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

const statusOptions = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export default function AdminOrders() {
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: orders, isLoading } = useAdminListOrders({ query: { enabled: isAuthenticated && isAdmin } });
  const updateStatusMutation = useAdminUpdateOrderStatus();

  if (!authLoading && (!isAuthenticated || !isAdmin)) {
    navigate("/");
    return null;
  }

  const handleStatusChange = (orderId: number, status: string) => {
    updateStatusMutation.mutate(
      { id: orderId, data: { status: status as "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAdminListOrdersQueryKey() });
          toast({ title: `Order #${orderId} status updated to ${status}` });
        },
        onError: () => {
          toast({ title: "Failed to update order status", variant: "destructive" });
        },
      }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">All Orders</h1>
        <p className="text-muted-foreground mt-1">{isLoading ? "..." : `${orders?.length ?? 0} orders total`}</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : orders?.length === 0 ? (
        <div className="text-center py-20">
          <ShoppingBag className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No orders yet</h3>
          <p className="text-muted-foreground">Orders will appear here once customers start shopping.</p>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-card-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40">
              <tr>
                <th className="text-left py-3 px-4 font-medium">Order</th>
                <th className="text-left py-3 px-4 font-medium hidden md:table-cell">Customer</th>
                <th className="text-left py-3 px-4 font-medium hidden sm:table-cell">Date</th>
                <th className="text-left py-3 px-4 font-medium">Total</th>
                <th className="text-left py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders?.map((order) => (
                <tr key={order.id} className="hover:bg-muted/30" data-testid={`admin-order-${order.id}`}>
                  <td className="py-3 px-4">
                    <p className="font-medium">#{order.id}</p>
                    <p className="text-xs text-muted-foreground">{(order.items as unknown[]).length} item(s)</p>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">
                    {order.userName ?? `User #${order.userId}`}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">
                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td className="py-3 px-4 font-semibold">${order.total.toFixed(2)}</td>
                  <td className="py-3 px-4">
                    <Select
                      value={order.status}
                      onValueChange={(v) => handleStatusChange(order.id, v)}
                      disabled={updateStatusMutation.isPending}
                    >
                      <SelectTrigger className="w-36 h-8 text-xs" data-testid={`order-status-${order.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map((s) => (
                          <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
