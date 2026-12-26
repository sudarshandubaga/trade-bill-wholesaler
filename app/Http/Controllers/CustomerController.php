<?php

namespace App\Http\Controllers;

use App\Models\CreditDebitNote;
use App\Models\Customer;
use App\Models\Sale;
use App\Models\Tenant;
use App\Models\Voucher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CustomerController extends Controller
{
    private function getCurrentTenant(): Tenant
    {
        return Auth::guard('web')->user()
            ?? request()->attributes->get('tenant')
            ?? app(\App\Services\TenantManager::class)->resolveTenant(request());
    }

    /**
     * List customers for current tenant.
     */
    public function index(Request $request): JsonResponse
    {
        $tenant = $this->getCurrentTenant();

        $query = Customer::where('tenant_id', $tenant->id)
            ->withCount('sales')
            ->orderBy('name');

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('mobile_no', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('gstin', 'like', "%{$search}%");
            });
        }

        $customers = $query
            ->withSum('sales as total_sales_amount', 'total_amount')
            ->get();

        $receiptSums = Voucher::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('type', 'receipt')
            ->selectRaw('party_id, SUM(amount) as total')
            ->groupBy('party_id')
            ->pluck('total', 'party_id');

        $paymentSums = Voucher::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('type', 'payment')
            ->selectRaw('party_id, SUM(amount) as total')
            ->groupBy('party_id')
            ->pluck('total', 'party_id');

        $creditNoteSums = CreditDebitNote::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('type', 'credit_note')
            ->selectRaw('party_id, SUM(total_amount) as total')
            ->groupBy('party_id')
            ->pluck('total', 'party_id');

        $debitNoteSums = CreditDebitNote::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('type', 'debit_note')
            ->selectRaw('party_id, SUM(total_amount) as total')
            ->groupBy('party_id')
            ->pluck('total', 'party_id');

        $customers->each(function ($c) use ($receiptSums, $paymentSums, $creditNoteSums, $debitNoteSums) {
            $c->current_balance = round(
                (float) $c->opening_balance
                + (float) ($c->total_sales_amount ?? 0)
                + (float) ($paymentSums[$c->id] ?? 0)
                + (float) ($debitNoteSums[$c->id] ?? 0)
                - (float) ($receiptSums[$c->id] ?? 0)
                - (float) ($creditNoteSums[$c->id] ?? 0),
                2
            );
        });

        return response()->json($customers);
    }

    /**
     * Store new customer.
     */
    public function store(Request $request): JsonResponse
    {
        $tenant = $this->getCurrentTenant();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'mobile_no' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255',
            'gstin' => 'nullable|string|max:50',
            'state' => 'nullable|string|max:100',
            'city' => 'nullable|string|max:100',
            'address' => 'nullable|string|max:500',
            'opening_balance' => 'nullable|numeric',
            'vehicle_no' => 'nullable|string|max:50',
            'vehicle_model' => 'nullable|string|max:100',
        ]);

        $openingBal = (float)($validated['opening_balance'] ?? 0);

        $customer = Customer::create([
            'tenant_id' => $tenant->id,
            'name' => $validated['name'],
            'mobile_no' => $validated['mobile_no'] ?? null,
            'email' => $validated['email'] ?? null,
            'gstin' => ! empty($validated['gstin']) ? strtoupper(trim($validated['gstin'])) : null,
            'state' => $validated['state'] ?? null,
            'city' => $validated['city'] ?? null,
            'address' => $validated['address'] ?? null,
            'opening_balance' => $openingBal,
            'current_balance' => $openingBal,
            'vehicle_no' => $validated['vehicle_no'] ?? null,
            'vehicle_model' => $validated['vehicle_model'] ?? null,
            'points' => 0.00,
        ]);

        return response()->json([
            'message' => 'Customer created successfully',
            'customer' => $customer->loadCount('sales'),
        ], 201);
    }

    /**
     * Update existing customer.
     */
    public function update(Request $request, $id): JsonResponse
    {
        $tenant = $this->getCurrentTenant();
        $customer = Customer::where('tenant_id', $tenant->id)->findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'mobile_no' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255',
            'gstin' => 'nullable|string|max:50',
            'state' => 'nullable|string|max:100',
            'city' => 'nullable|string|max:100',
            'address' => 'nullable|string|max:500',
            'opening_balance' => 'nullable|numeric',
            'current_balance' => 'nullable|numeric',
            'vehicle_no' => 'nullable|string|max:50',
            'vehicle_model' => 'nullable|string|max:100',
        ]);

        $newOpening = array_key_exists('opening_balance', $validated) && $validated['opening_balance'] !== null
            ? (float) $validated['opening_balance']
            : (float) $customer->opening_balance;

        $salesTotal = (float) Sale::where('tenant_id', $tenant->id)
            ->where('customer_id', $customer->id)
            ->sum('total_amount');
        $receiptTotal = (float) Voucher::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('party_id', $customer->id)
            ->where('type', 'receipt')
            ->sum('amount');
        $paymentTotal = (float) Voucher::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('party_id', $customer->id)
            ->where('type', 'payment')
            ->sum('amount');
        $creditNoteTotal = (float) CreditDebitNote::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('party_id', $customer->id)
            ->where('type', 'credit_note')
            ->sum('total_amount');
        $debitNoteTotal = (float) CreditDebitNote::where('tenant_id', $tenant->id)
            ->where('party_type', 'customer')
            ->where('party_id', $customer->id)
            ->where('type', 'debit_note')
            ->sum('total_amount');

        $computedBalance = round(
            $newOpening + $salesTotal + $paymentTotal + $debitNoteTotal - $receiptTotal - $creditNoteTotal,
            2
        );

        $newCurrentBalance = array_key_exists('current_balance', $validated) && $validated['current_balance'] !== null
            ? (float) $validated['current_balance']
            : $computedBalance;

        $customer->update([
            'name' => $validated['name'],
            'mobile_no' => $validated['mobile_no'] ?? null,
            'email' => $validated['email'] ?? null,
            'gstin' => ! empty($validated['gstin']) ? strtoupper(trim($validated['gstin'])) : null,
            'state' => $validated['state'] ?? null,
            'city' => $validated['city'] ?? null,
            'address' => $validated['address'] ?? null,
            'opening_balance' => $newOpening,
            'current_balance' => $newCurrentBalance,
            'vehicle_no' => $validated['vehicle_no'] ?? null,
            'vehicle_model' => $validated['vehicle_model'] ?? null,
        ]);

        return response()->json([
            'message' => 'Customer updated successfully',
            'customer' => $customer->fresh()->loadCount('sales'),
        ]);
    }

    /**
     * Delete customer.
     */
    public function destroy($id): JsonResponse
    {
        $tenant = $this->getCurrentTenant();
        $customer = Customer::where('tenant_id', $tenant->id)->findOrFail($id);
        $customer->delete();

        return response()->json([
            'message' => 'Customer deleted successfully',
        ]);
    }
}
