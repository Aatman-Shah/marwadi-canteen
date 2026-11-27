import { useCallback, useEffect, useRef, useState } from 'react'
import { ownerApi } from '../../lib/api.js'
import { money } from '../../lib/format.js'
import { useNotifications } from '../../context/NotificationContext.jsx'
import { prepareFoodImage } from '../../lib/imageUpload.js'

const BLANK = {
  name: '',
  category_id: '',
  price: '',
  description: '',
  stock_qty: 50,
  low_stock_threshold: 5,
  is_veg: 1,
  is_available: 1,
}

function imageSrc(item) {
  if (!item?.has_image) return ''
  const version = item.updated_at ? `&v=${encodeURIComponent(item.updated_at)}` : ''
  return `/api/image?id=${encodeURIComponent(item.id)}${version}`
}

export default function MenuManage() {
  const [rows, setRows] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(BLANK)
  const [editing, setEditing] = useState(null)
  const [categoryName, setCategoryName] = useState('')
  const [imageData, setImageData] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [removeImage, setRemoveImage] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const categoryInputRef = useRef(null)
  const fileInputRef = useRef(null)
  const { notify } = useNotifications()

  const load = useCallback(async () => {
    try {
      const [menu, cats] = await Promise.all([ownerApi.get('menu'), ownerApi.get('categories')])
      setRows(menu.rows || [])
      setCategories(cats.rows || [])
      setForm((prev) => ({ ...prev, category_id: prev.category_id || cats.rows?.[0]?.id || '' }))
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  function edit(item) {
    setEditing(item.id)
    setForm({
      name: item.name || '',
      category_id: item.category_id || categories[0]?.id || '',
      price: item.price ?? '',
      description: item.description || '',
      stock_qty: item.stock_qty ?? 0,
      low_stock_threshold: item.low_stock_threshold ?? 5,
      is_veg: Number(item.is_veg) === 1 ? 1 : 0,
      is_available: Number(item.is_available) === 1 ? 1 : 0,
    })
    setImageData(null)
    setRemoveImage(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
    const currentImage = imageSrc(item)
    setImagePreview(currentImage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function reset() {
    setEditing(null)
    setForm({ ...BLANK, category_id: categories[0]?.id || '' })
    setImageData(null)
    setImagePreview('')
    setRemoveImage(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function chooseImage(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    try {
      const prepared = await prepareFoodImage(file)
      setImageData(prepared)
      setRemoveImage(false)
      setImagePreview(`data:image/jpeg;base64,${prepared.base64}`)
    } catch (e) {
      setError(e.message)
      event.target.value = ''
    }
  }

  function clearPhoto() {
    if (fileInputRef.current) fileInputRef.current.value = ''
    setImageData(null)
    setImagePreview('')
    setRemoveImage(Boolean(editing && imageSrc(rows.find((row) => row.id === editing))))
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const payload = { ...form, id: editing }
      const result = await ownerApi.post(editing ? 'update_menu_item' : 'add_menu_item', payload)
      const savedId = editing || result.item?.id
      let photoNote = ''

      if (savedId && editing && removeImage) {
        await ownerApi.post('remove_menu_image', { id: savedId })
        photoNote = ' Photo removed.'
      } else if (savedId && imageData) {
        await ownerApi.post('update_menu_image', {
          id: savedId,
          image_base64: imageData.base64,
          image_mime: imageData.mime,
        })
        photoNote = ' Photo saved.'
      }

      notify('Menu saved', `${editing ? 'Item details updated.' : `${form.name} added to the menu.`}${photoNote}`, 'success')
      reset()
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggle(item) {
    try {
      const isAvailable = Number(item.is_available) === 1 ? 0 : 1
      await ownerApi.post('toggle_menu_item', { id: item.id, is_available: isAvailable })
      notify('Availability updated', `${item.name} is now ${isAvailable ? 'available' : 'unavailable'}.`, 'success')
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete ${item.name}? This cannot be undone.`)) return
    try {
      await ownerApi.post('delete_menu_item', { id: item.id })
      notify('Item deleted', `${item.name} removed from the menu.`, 'warning')
      if (editing === item.id) reset()
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function addCategory(event) {
    event.preventDefault()
    const name = categoryName.trim()
    if (!name) return
    try {
      const result = await ownerApi.post('add_category', { name })
      const newId = result.rows?.[0]?.id
      setForm((prev) => ({ ...prev, category_id: newId || prev.category_id }))
      setCategoryName('')
      notify('Category added', `${name} is ready to use and selected below.`, 'success')
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <>
      <div className="page-title">
        <div><h1>Menu</h1><p className="muted">Edit prices, stock, photos, and availability. Customer pages refresh automatically.</p></div>
      </div>
      {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}

      <form className="card admin-form" onSubmit={save}>
        <h3 style={{ marginTop: 0 }}>{editing ? `Edit item #${editing}` : 'Add a menu item'}</h3>
        <div className="admin-grid">
          <div className="field"><label>Name</label><input value={form.name} onChange={(e) => update('name', e.target.value)} required /></div>
          <div className="field category-field">
            <label>Category</label>
            <div className="category-row">
              <select value={form.category_id} onChange={(e) => update('category_id', e.target.value)} required>
                <option value="">Choose category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => categoryInputRef.current?.focus()}>Add new</button>
            </div>
            <small>New category? Use the “Add a new category” box below.</small>
          </div>
          <div className="field"><label>Price (₹)</label><input type="number" min="0" step="0.01" value={form.price} onChange={(e) => update('price', e.target.value)} required /></div>
          <div className="field"><label>Stock</label><input type="number" min="0" value={form.stock_qty} onChange={(e) => update('stock_qty', e.target.value)} /></div>
          <div className="field"><label>Low-stock alert</label><input type="number" min="0" value={form.low_stock_threshold} onChange={(e) => update('low_stock_threshold', e.target.value)} /></div>
          <div className="field"><label>Description</label><input value={form.description} onChange={(e) => update('description', e.target.value)} maxLength={255} /></div>
          <div className="field checkbox-field"><label><input type="checkbox" checked={Number(form.is_veg) === 1} onChange={(e) => update('is_veg', e.target.checked ? 1 : 0)} /> Vegetarian</label></div>
          <div className="field checkbox-field"><label><input type="checkbox" checked={Number(form.is_available) === 1} onChange={(e) => update('is_available', e.target.checked ? 1 : 0)} /> Available</label></div>
        </div>

        <div className="field photo-field">
          <label>Food photo</label>
          <div className="photo-upload-row">
            <div className="photo-preview">
              {imagePreview ? <img src={imagePreview} alt="Food preview" /> : <span>🍽️</span>}
            </div>
            <div className="photo-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                aria-label="Choose food photo"
                onChange={chooseImage}
              />
              <small>JPG, PNG, WEBP, or GIF. Large photos are resized automatically.</small>
              {imagePreview && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={clearPhoto}>
                  {editing && !removeImage && imageSrc(rows.find((row) => row.id === editing)) ? 'Remove current photo' : 'Remove photo'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="row-actions">
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add item'}</button>
          {editing && <button type="button" className="btn btn-secondary" onClick={reset}>Cancel</button>}
        </div>
      </form>

      <form className="card category-add" onSubmit={addCategory}>
        <div className="category-add-copy">
          <strong>Add a new category</strong>
          <span>Create a category first, then assign food items to it.</span>
        </div>
        <input
          ref={categoryInputRef}
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
          placeholder="e.g. Combos"
          aria-label="New category name"
          maxLength={100}
        />
        <button className="btn btn-secondary btn-sm">Add category</button>
      </form>

      <div className="card table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Item</th><th>Photo</th><th>Price</th><th>Stock</th><th>Available</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td><strong>{item.name}</strong><div className="muted">Category #{item.category_id}</div></td>
                <td>
                  {item.has_image
                    ? <img className="menu-thumb" src={imageSrc(item)} alt="" />
                    : <span className="muted">—</span>}
                </td>
                <td>{money(item.price)}</td>
                <td>{item.stock_qty}</td>
                <td>{Number(item.is_available) === 1 ? 'Yes' : 'No'}</td>
                <td>
                  <div className="row-actions">
                    <button className="btn btn-secondary btn-sm" onClick={() => edit(item)}>Edit</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => toggle(item)}>{Number(item.is_available) === 1 ? 'Hide' : 'Show'}</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => remove(item)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="muted" style={{ padding: 16 }}>No menu items yet.</p>}
      </div>
    </>
  )
}
