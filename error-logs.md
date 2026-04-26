# Error Logs

See `error-handling/` directory for root-cause analysis and fixes.

## Active Issues

### QuotaExceededError (localStorage overflow)
**File**: `error-handling/quotaexceedederror-localstorage-overflow.md`
**Status**: Fixed — added `writeFailHandler` and cleaned `partialize` in `src/store/useStore.ts`
**User fix**: Clear `localStorage` via dev tools: `localStorage.removeItem('cartly-storage-v2')`

### NotAllowedError (Camera permission dismissed)
**File**: Handled inline in `scan/page.tsx`
**Status**: User chose to upload instead — already handled gracefully
