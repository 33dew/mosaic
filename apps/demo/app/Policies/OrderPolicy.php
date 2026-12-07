<?php

namespace App\Policies;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Order $order): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Order $order): bool
    {
        return $order->status !== OrderStatus::Delivered;
    }

    public function delete(User $user, Order $order): bool
    {
        return in_array($order->status, [OrderStatus::Pending, OrderStatus::Cancelled], true);
    }
}
