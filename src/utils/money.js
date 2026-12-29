export const moneyFmt = (v) => {
  if (v === null || v === undefined || v === '') return ''
  const n = Number(String(v).replace(/,/g, ''))
  if (isNaN(n)) return String(v)
  return n.toLocaleString('vi-VN')
}

export const moneyParse = (v) => {
  if (v === null || v === undefined || v === '') return ''
  return String(v).replace(/,/g, '')
}
