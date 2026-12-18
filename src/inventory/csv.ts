import Papa from 'papaparse'
import { validPart, newId, type Part } from './data'
const headers = ['Mã', 'Tên', 'Số lượng', 'Đơn giá', 'Vị trí']
export function exportParts(parts: Part[]) {
  return Papa.unparse(
    { fields: headers, data: parts.map((p) => [p.code, p.name, p.qty, p.price, p.location]) },
    { escapeFormulae: true },
  )
}
export function importParts(text: string, existing: Part[]) {
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy', delimiter: ',' })
  const [head, ...rows] = parsed.data
  if (parsed.errors.length || !rows.length || JSON.stringify(head) !== JSON.stringify(headers))
    throw Error('CSV cần dòng đầu “' + headers.join(',') + '” và dữ liệu phân cách bằng dấu phẩy.')
  const codes = new Set(existing.map((p) => p.code.toLowerCase()))
  return rows.map((row, i) => {
    const [code, name, q, price, location] = row.map((s) => s.trim())
    const p = { id: newId(), code, name, qty: Number(q), price: Number(price), location }
    if (row.length !== 5 || !q || !price || !validPart(p) || codes.has(code.toLowerCase()))
      throw Error('Dòng ' + (i + 2) + ' sai dữ liệu hoặc trùng mã. Chưa nhập dòng nào.')
    codes.add(code.toLowerCase())
    return p
  })
}
