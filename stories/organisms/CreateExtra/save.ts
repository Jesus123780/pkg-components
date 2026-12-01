/** True when the save handler confirmed the complements were created. */
export const isExtraSaveConfirmed = (result: unknown): boolean => {
  if (result === true) return true
  const value = result as {
    success?: unknown
    data?: { updateMultipleExtProduct?: { success?: unknown } | null } | null
  } | null | undefined
  return value?.success === true || value?.data?.updateMultipleExtProduct?.success === true
}
