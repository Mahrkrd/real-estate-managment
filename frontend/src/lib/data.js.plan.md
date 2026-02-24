# Contract System Refactoring Plan

## 1. Unified Structure (One ID)
- Ensure **Step 1 (Land)** creates the main record.
- Ensure **Step 2 (Finance)** updates the *existing* record by adding/updating the `financeContract` field.
- Verify `savedContract.id` is used correctly in the frontend to link them.

## 2. Independent Per-User Sequential Numbering
- Modify `useContractStore.getNextContractNumber(userId)`:
    - Count only contracts where `createdBy === userId`.
    - Find the maximum sequential number for that specific user.
    - Return `max + 1`.
- Clean up the `contractNumber` format:
    - User wants "ID 1", "ID 2". 
    - I will use `contractNumber` for display and internal tracking of this sequence.
    - Format: `ژ. ${currentYear}-${sequence}` (Keep the prefix for professional look, or pure number? I will keep the custom logic but ensure the sequence is correct).

## 3. System Reset
- Add `clearAllContracts()` to `useContractStore`.
- This will:
    - Set `contracts: []`.
    - Clear `localStorage.removeItem('contractStore_contracts')`.
    - Effectively reset all counters to 0 (next is 1).

## 4. Database Structure
- One main object per "Deal":
```json
{
  "id": 162548..., 
  "contractNumber": "ژ. 2026-1",
  "contractStep": 1, // or 2
  "landContract": { ... }, // Optional: land specific data if not at top level
  "financeContract": { ... }, // Optional: finance specific data
  "createdBy": 1, // User A
  ...
}
```
*Note: Currently, land data is at the root of the contract object, and finance data is in `{ financeContract }`. This is acceptable and maintains "One ID".*

## 5. Implementation Steps
1. Update `lib/data.js` with `clearAllContracts` and improved `getNextContractNumber`.
2. Call `clearAllContracts` once to fulfill the "Delete ALL" requirement.
3. Verify Step 1/Step 2 workflow in `sale/[id]/page.jsx`.
