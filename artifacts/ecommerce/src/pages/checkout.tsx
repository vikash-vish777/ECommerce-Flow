import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { MapPin, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  useGetCart,
  usePlaceOrder,
  getGetCartQueryKey,
  getListOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const schema = z.object({
  shippingAddress: z.string().min(10, "Please enter a complete address"),
});

type FormData = z.infer<typeof schema>;

export default function Checkout() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: cart, isLoading } = useGetCart({ query: { enabled: isAuthenticated } });
  const placeOrderMutation = usePlaceOrder();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { shippingAddress: "" },
  });

  if (!authLoading && !isAuthenticated) {
    navigate("/login");
    return null;
  }

  if (isLoading || authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Your cart is empty</h2>
        <Button onClick={() => navigate("/products")}>Browse Products</Button>
      </div>
    );
  }

  const onSubmit = (data: FormData) => {
    placeOrderMutation.mutate(
      { data },
      {
        onSuccess: (order) => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          toast({ title: "Order placed successfully!", description: `Order #${order.id} confirmed.` });
          navigate(`/orders/${order.id}`);
        },
        onError: (err: unknown) => {
          const message = (err as { data?: { error?: string } })?.data?.error ?? "Failed to place order";
          toast({ title: message, variant: "destructive" });
        },
      }
    );
  };

  const shipping = (cart?.total ?? 0) >= 50 ? 0 : 5.99;
  const total = (cart?.total ?? 0) + shipping;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Shipping Form */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold">Shipping Address</h2>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="shippingAddress">Full Address</Label>
              <Textarea
                id="shippingAddress"
                placeholder="123 Main St, City, State, ZIP, Country"
                rows={4}
                data-testid="checkout-address"
                {...form.register("shippingAddress")}
              />
              {form.formState.errors.shippingAddress && (
                <p className="text-destructive text-xs mt-1">
                  {form.formState.errors.shippingAddress.message}
                </p>
              )}
            </div>

            <Alert className="bg-muted/50">
              <AlertDescription className="text-xs">
                This is a demo store. No real payment is processed. Your order will be placed immediately.
              </AlertDescription>
            </Alert>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={placeOrderMutation.isPending}
              data-testid="checkout-place-order"
            >
              {placeOrderMutation.isPending ? "Placing Order..." : `Place Order — $${total.toFixed(2)}`}
            </Button>
          </form>
        </div>

        {/* Order Summary */}
        <div className="bg-card rounded-xl border border-card-border p-5">
          <h2 className="font-semibold mb-4">Order Summary</h2>
          <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
            {items.map((item) => (
              <div key={item.productId} className="flex justify-between text-sm">
                <span className="text-muted-foreground line-clamp-1 flex-1 mr-2">
                  {item.productName} x{item.quantity}
                </span>
                <span className="font-medium shrink-0">${item.subtotal.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <Separator className="my-3" />
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>${cart?.total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className={shipping === 0 ? "text-green-600" : ""}>{shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</span>
            </div>
          </div>
          <Separator className="my-3" />
          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
