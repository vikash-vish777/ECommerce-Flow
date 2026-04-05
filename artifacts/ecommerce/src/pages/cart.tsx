import { Link, useLocation } from "wouter";
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  useGetCart,
  useUpdateCartItem,
  useRemoveFromCart,
  useClearCart,
  getGetCartQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

export default function Cart() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: cart, isLoading } = useGetCart({ query: { enabled: isAuthenticated } });
  const updateMutation = useUpdateCartItem();
  const removeMutation = useRemoveFromCart();
  const clearMutation = useClearCart();

  if (!authLoading && !isAuthenticated) {
    navigate("/login");
    return null;
  }

  if (isLoading || authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-32" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
    );
  }

  const items = cart?.items ?? [];

  const handleQuantityChange = (productId: number, quantity: number) => {
    updateMutation.mutate(
      { productId, data: { quantity } },
      {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() }),
        onError: () => toast({ title: "Failed to update", variant: "destructive" }),
      }
    );
  };

  const handleRemove = (productId: number) => {
    removeMutation.mutate(
      { productId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          toast({ title: "Item removed from cart" });
        },
      }
    );
  };

  const handleClear = () => {
    clearMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Cart cleared" });
      },
    });
  };

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <ShoppingCart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
        <p className="text-muted-foreground mb-6">Add some items to get started.</p>
        <Link href="/products">
          <Button size="lg" data-testid="cart-browse-products">Browse Products</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Your Cart</h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          className="text-destructive hover:text-destructive"
          data-testid="cart-clear"
        >
          <Trash2 className="w-4 h-4 mr-1" />
          Clear Cart
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {items.map((item) => (
            <div
              key={item.productId}
              className="flex gap-4 p-4 bg-card rounded-xl border border-card-border"
              data-testid={`cart-item-${item.productId}`}
            >
              {item.productImage && (
                <img
                  src={item.productImage}
                  alt={item.productName}
                  className="w-20 h-20 rounded-lg object-cover bg-muted shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm line-clamp-2 mb-1">{item.productName}</p>
                <p className="text-primary font-semibold">${item.price.toFixed(2)}</p>
                <div className="flex items-center gap-2 mt-3">
                  <div className="flex items-center border border-border rounded-lg overflow-hidden">
                    <button
                      className="px-2 py-1 hover:bg-muted transition-colors"
                      onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                      disabled={updateMutation.isPending}
                      data-testid={`cart-decrease-${item.productId}`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 py-1 text-sm font-medium">{item.quantity}</span>
                    <button
                      className="px-2 py-1 hover:bg-muted transition-colors"
                      onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                      disabled={updateMutation.isPending}
                      data-testid={`cart-increase-${item.productId}`}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    className="text-muted-foreground hover:text-destructive transition-colors ml-auto"
                    onClick={() => handleRemove(item.productId)}
                    data-testid={`cart-remove-${item.productId}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="font-bold shrink-0">${item.subtotal.toFixed(2)}</p>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-card rounded-xl border border-card-border p-5 h-fit">
          <h2 className="font-semibold mb-4">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Items ({cart?.itemCount})</span>
              <span>${cart?.total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className={cart && cart.total >= 50 ? "text-green-600" : ""}>
                {cart && cart.total >= 50 ? "Free" : "$5.99"}
              </span>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-bold text-lg mb-4">
            <span>Total</span>
            <span>${((cart?.total ?? 0) + ((cart?.total ?? 0) >= 50 ? 0 : 5.99)).toFixed(2)}</span>
          </div>
          <Link href="/checkout">
            <Button className="w-full gap-2" size="lg" data-testid="cart-checkout">
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/products">
            <Button variant="ghost" className="w-full mt-2" size="sm">
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
