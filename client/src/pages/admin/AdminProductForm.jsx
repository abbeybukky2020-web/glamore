import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { Input, Textarea, Select } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Loading';
import { PageIntro, Toggle } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES } from '../../lib/constants';
import { cn, formatNaira, getErrorMessage, getFieldErrors } from '../../lib/utils';

const MAX_IMAGES = 8;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

let variantSeq = 0;
const newVariantKey = () => `variant-${(variantSeq += 1)}`;

function blankVariant(overrides = {}) {
  return { key: newVariantKey(), _id: undefined, label: '', sku: '', stock: '0', price: '', ...overrides };
}

function emptyForm(category = '') {
  return {
    name: '',
    category,
    brand: 'GLAMORE',
    price: '',
    compareAtPrice: '',
    shortDescription: '',
    description: '',
    optionName: '',
    tags: '',
    isFeatured: false,
    isPublished: true,
    images: [],
    variants: [blankVariant({ label: 'Default', stock: '10' })],
  };
}

function formFromProduct(product) {
  return {
    name: product.name || '',
    category: product.category || '',
    brand: product.brand || 'GLAMORE',
    price: String(product.price ?? ''),
    compareAtPrice: product.compareAtPrice != null ? String(product.compareAtPrice) : '',
    shortDescription: product.shortDescription || '',
    description: product.description || '',
    optionName: product.optionName || '',
    tags: (product.tags || []).join(', '),
    isFeatured: Boolean(product.isFeatured),
    isPublished: product.isPublished !== false,
    images: (product.images || []).map((image) => ({ url: image.url, publicId: image.publicId || null })),
    variants:
      product.variants?.length > 0
        ? product.variants.map((variant) =>
            blankVariant({
              _id: variant.id,
              label: variant.label || '',
              sku: variant.sku || '',
              stock: String(variant.stock ?? 0),
              price: variant.price != null ? String(variant.price) : '',
            })
          )
        : [blankVariant()],
  };
}

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Product name must be at least 2 characters';
  if (!form.category) errors.category = 'Please choose a category';
  if (form.brand.trim().length > 60) errors.brand = 'Brand must be 60 characters or fewer';
  if (form.price === '' || !(Number(form.price) > 0)) errors.price = 'Price must be greater than zero';
  if (form.compareAtPrice !== '' && Number(form.compareAtPrice) < 0) {
    errors.compareAtPrice = 'Compare-at price cannot be negative';
  }
  if (form.compareAtPrice !== '' && Number(form.compareAtPrice) > 0 && Number(form.compareAtPrice) <= Number(form.price)) {
    errors.compareAtPrice = 'Compare-at price should be higher than the selling price';
  }
  if (form.shortDescription.trim().length > 300) errors.shortDescription = 'Short description must be 300 characters or fewer';
  if (form.description.trim().length > 5000) errors.description = 'Description is too long';

  const tags = form.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  if (tags.length > 12) errors.tags = 'Up to 12 tags allowed';
  else if (tags.some((tag) => tag.length > 30)) errors.tags = 'Each tag must be 30 characters or fewer';

  if (form.variants.length === 0) errors.variants = 'Add at least one variant';
  form.variants.forEach((variant, index) => {
    if (!variant.label.trim()) errors[`variants.${index}.label`] = 'Label is required';
    else if (variant.label.trim().length > 60) errors[`variants.${index}.label`] = 'Label is too long';
    if (variant.sku.trim().length > 60) errors[`variants.${index}.sku`] = 'SKU is too long';
    const stock = Number(variant.stock);
    if (variant.stock === '' || !Number.isInteger(stock) || stock < 0) {
      errors[`variants.${index}.stock`] = 'Enter 0 or a positive whole number';
    }
    if (variant.price !== '' && (Number.isNaN(Number(variant.price)) || Number(variant.price) < 0)) {
      errors[`variants.${index}.price`] = 'Enter a valid price or leave blank';
    }
  });
  const labels = form.variants.map((variant) => variant.label.trim().toLowerCase()).filter(Boolean);
  if (labels.length && new Set(labels).size !== labels.length) {
    errors.variants = 'Each variant needs a unique label';
  }
  return errors;
}

function ProductFormSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Skeleton className="h-96 w-full rounded-2xl" />
          <Skeleton className="h-52 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function AdminProductForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState(() => emptyForm());
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [urlInput, setUrlInput] = useState('');
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlError, setUrlError] = useState('');

  const fileInputRef = useRef(null);
  const hydratedRef = useRef(null);
  const savedRef = useRef(false);
  const unsavedRef = useRef(new Set());
  const formRef = useRef(form);
  formRef.current = form;

  // Discard Cloudinary uploads that were never saved when leaving the page.
  useEffect(
    () => () => {
      if (!savedRef.current) {
        unsavedRef.current.forEach((publicId) => {
          adminApi.deleteUpload(publicId).catch(() => {});
        });
      }
      unsavedRef.current.clear();
    },
    []
  );

  // Reset when switching to the "new product" screen.
  useEffect(() => {
    if (isNew) {
      hydratedRef.current = null;
      savedRef.current = false;
      setForm(emptyForm());
      setErrors({});
      setServerError('');
    }
  }, [isNew, id]);

  const productQuery = useQuery({
    queryKey: ['admin', 'product', id],
    queryFn: () => adminApi.product(id),
    enabled: !isNew,
  });

  useEffect(() => {
    const product = productQuery.data;
    if (!product || hydratedRef.current === product.id) return;
    hydratedRef.current = product.id;
    savedRef.current = false;
    setForm(formFromProduct(product));
  }, [productQuery.data]);

  const mutation = useMutation({
    mutationFn: (payload) => (isNew ? adminApi.createProduct(payload) : adminApi.updateProduct(id, payload)),
    onSuccess: (product) => {
      savedRef.current = true;
      unsavedRef.current.clear();
      toast.success(isNew ? 'Product created and ready to sell.' : 'Product updated successfully.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['product', product.slug] });
      if (!isNew) queryClient.setQueryData(['admin', 'product', id], product);
      navigate('/admin/products');
    },
    onError: (error) => {
      const fieldErrors = getFieldErrors(error);
      setErrors(fieldErrors);
      const message = getErrorMessage(error, 'Unable to save this product. Please try again.');
      setServerError(message);
      toast.error(message);
    },
  });

  const setField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const updateVariant = (index, field, value) => {
    setForm((previous) => {
      const variants = previous.variants.map((variant, i) => (i === index ? { ...variant, [field]: value } : variant));
      return { ...previous, variants };
    });
    setErrors((previous) => {
      const key = `variants.${index}.${field}`;
      if (!previous[key] && !previous.variants) return previous;
      const next = { ...previous };
      delete next[key];
      delete next.variants;
      return next;
    });
  };

  const addVariant = () => {
    setForm((previous) => ({
      ...previous,
      variants: [...previous.variants, blankVariant()],
    }));
    setErrors((previous) => ({ ...previous, variants: undefined }));
  };

  const removeVariant = (index) => {
    setForm((previous) =>
      previous.variants.length <= 1 ? previous : { ...previous, variants: previous.variants.filter((_, i) => i !== index) }
    );
    setErrors({});
  };

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const remaining = MAX_IMAGES - formRef.current.images.length;
    if (remaining <= 0) {
      toast.error(`You can add up to ${MAX_IMAGES} images per product.`);
      return;
    }
    const invalidType = files.find((file) => !ALLOWED_TYPES.includes(file.type));
    if (invalidType) {
      toast.error(`${invalidType.name} isn't supported. Please use JPG, PNG or WebP images.`);
      return;
    }
    const tooBig = files.find((file) => file.size > MAX_FILE_SIZE);
    if (tooBig) {
      toast.error(`${tooBig.name} is larger than 5MB. Please compress it and try again.`);
      return;
    }

    const capacity = Math.min(remaining, 6);
    if (files.length > capacity) {
      toast.info(`Uploading ${capacity} image${capacity === 1 ? '' : 's'} now — you can add the rest afterwards.`);
    }
    const batch = files.slice(0, capacity);

    setUploading(true);
    setProgress(0);
    try {
      const uploaded = await adminApi.uploadImages(batch, (event) => {
        if (event.total) setProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      });
      uploaded.forEach((image) => {
        if (image.publicId) unsavedRef.current.add(image.publicId);
      });
      setForm((previous) => ({
        ...previous,
        images: [
          ...previous.images,
          ...uploaded.map((image) => ({ url: image.url, publicId: image.publicId || null })),
        ],
      }));
      toast.success(`${uploaded.length} image${uploaded.length === 1 ? '' : 's'} uploaded. Remember to save your changes.`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Image upload failed. Please try again.'));
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (index) => {
    const image = formRef.current.images[index];
    if (!image) return;
    if (image.publicId && unsavedRef.current.has(image.publicId)) {
      unsavedRef.current.delete(image.publicId);
      adminApi.deleteUpload(image.publicId).catch(() => {});
    }
    setForm((previous) => ({ ...previous, images: previous.images.filter((_, i) => i !== index) }));
  };

  const makeCover = (index) => {
    setForm((previous) => {
      if (index <= 0 || index >= previous.images.length) return previous;
      const images = [...previous.images];
      const [picked] = images.splice(index, 1);
      images.unshift(picked);
      return { ...previous, images };
    });
  };

  const addImageUrl = () => {
    const value = urlInput.trim();
    if (!value) return;
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      setUrlError('Enter a valid image URL starting with http:// or https://');
      return;
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      setUrlError('Enter a valid image URL starting with http:// or https://');
      return;
    }
    if (form.images.length >= MAX_IMAGES) {
      setUrlError(`You can add up to ${MAX_IMAGES} images per product.`);
      return;
    }
    if (form.images.some((image) => image.url === value)) {
      setUrlError('That image has already been added.');
      return;
    }
    setForm((previous) => ({ ...previous, images: [...previous.images, { url: value, publicId: null }] }));
    setUrlInput('');
    setUrlError('');
    setUrlOpen(false);
  };

  const totalStock = useMemo(
    () =>
      form.variants.reduce((sum, variant) => {
        const value = Number(variant.stock);
        return sum + (Number.isFinite(value) && value > 0 ? value : 0);
      }, 0),
    [form.variants]
  );

  const onSubmit = (event) => {
    event.preventDefault();
    setServerError('');
    const nextErrors = validate(formRef.current);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please fix the highlighted fields before saving.');
      const firstKey = Object.keys(nextErrors)[0];
      const target = document.querySelector(`[data-field="${firstKey}"]`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const current = formRef.current;
    const payload = {
      name: current.name.trim(),
      category: current.category,
      brand: current.brand.trim() || 'GLAMORE',
      price: Number(current.price),
      compareAtPrice: current.compareAtPrice === '' ? null : Number(current.compareAtPrice),
      shortDescription: current.shortDescription.trim(),
      description: current.description.trim(),
      optionName: current.optionName.trim(),
      images: current.images.map((image) => ({ url: image.url, publicId: image.publicId || null })),
      variants: current.variants.map((variant) => ({
        ...(variant._id ? { _id: variant._id } : {}),
        label: variant.label.trim(),
        sku: variant.sku.trim(),
        stock: Number(variant.stock),
        price: variant.price === '' ? null : Number(variant.price),
      })),
      tags: current.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      isFeatured: current.isFeatured,
      isPublished: current.isPublished,
    };
    mutation.mutate(payload);
  };

  if (!isNew && productQuery.isLoading) return <ProductFormSkeleton />;

  if (!isNew && (productQuery.isError || !productQuery.data)) {
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center">
        <h2 className="font-display text-2xl font-medium text-ink">Product not found</h2>
        <p className="mt-2 text-sm text-muted">
          It may have been deleted, or the link is incorrect. Head back to your product list to continue.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button to="/admin/products" variant="primary">
            Back to products
          </Button>
          <Button variant="outline" onClick={() => productQuery.refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const product = productQuery.data;
  const atImageLimit = form.images.length >= MAX_IMAGES;

  return (
    <form onSubmit={onSubmit} noValidate>
      <Link
        to="/admin/products"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All products
      </Link>

      <PageIntro
        title={isNew ? 'Add a new product' : 'Edit product'}
        description={
          isNew
            ? 'Fill in the details below. You can save it as hidden first and publish when you are ready.'
            : 'Update product details, images, pricing and stock. Changes go live as soon as you save.'
        }
        actions={
          !isNew && product ? (
            <Button to={`/product/${product.slug}`} variant="light" size="sm">
              <ExternalLink className="h-3.5 w-3.5" /> View in store
            </Button>
          ) : null
        }
      />

      {serverError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="flex-1">{serverError}</p>
          <button
            type="button"
            onClick={() => setServerError('')}
            className="rounded-full p-1 text-red-500 transition hover:bg-red-100"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Basics */}
          <section className="card-lux p-5 sm:p-6">
            <h3 className="font-display text-xl font-semibold text-ink">Product details</h3>
            <p className="mt-1 text-sm text-muted">The name, category and pricing shoppers see in your store.</p>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <Input
                label="Product name"
                required
                placeholder="e.g. Amber Silk Wrap Dress"
                value={form.name}
                onChange={(event) => setField('name', event.target.value)}
                error={errors.name}
                containerClassName="sm:col-span-2"
                data-field="name"
                maxLength={140}
              />
              <Select
                label="Category"
                required
                placeholder="Choose a category"
                value={form.category}
                onChange={(event) => setField('category', event.target.value)}
                error={errors.category}
                data-field="category"
              >
                {CATEGORIES.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.label}
                  </option>
                ))}
              </Select>
              <Input
                label="Brand"
                placeholder="GLAMORE"
                value={form.brand}
                onChange={(event) => setField('brand', event.target.value)}
                error={errors.brand}
                maxLength={60}
              />
              <Input
                label="Price (₦)"
                required
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="e.g. 24500"
                value={form.price}
                onChange={(event) => setField('price', event.target.value)}
                error={errors.price}
                hint="The selling price customers pay."
                data-field="price"
              />
              <Input
                label="Compare-at price (₦)"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="Optional — e.g. 30000"
                value={form.compareAtPrice}
                onChange={(event) => setField('compareAtPrice', event.target.value)}
                error={errors.compareAtPrice}
                hint="Show a strike-through original price to highlight savings."
                data-field="compareAtPrice"
              />
              <Textarea
                label="Short description"
                placeholder="One or two sentences that appear under the product name."
                rows={2}
                maxLength={300}
                value={form.shortDescription}
                onChange={(event) => setField('shortDescription', event.target.value)}
                error={errors.shortDescription}
                containerClassName="sm:col-span-2"
              />
              <Textarea
                label="Full description"
                placeholder="Describe the fabric, fit, finish, dimensions, ingredients — whatever helps a customer decide."
                rows={6}
                maxLength={5000}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                error={errors.description}
                containerClassName="sm:col-span-2"
              />
              <Input
                label="Option name"
                placeholder="e.g. Size, Colour, Length"
                value={form.optionName}
                onChange={(event) => setField('optionName', event.target.value)}
                hint="What the variants represent. Leave blank for single-option products."
                maxLength={40}
              />
              <Input
                label="Tags"
                placeholder="e.g. dress, silk, occasion"
                value={form.tags}
                onChange={(event) => setField('tags', event.target.value)}
                error={errors.tags}
                hint="Separate tags with commas (up to 12). Used for search."
              />
            </div>
          </section>

          {/* Images */}
          <section className="card-lux p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-ink">Product images</h3>
                <p className="mt-1 text-sm text-muted">
                  JPG, PNG or WebP · up to 5MB each · {form.images.length}/{MAX_IMAGES} added. The first image is the cover.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {form.images.map((image, index) => (
                <div
                  key={`${image.url}-${image.publicId || index}`}
                  className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-line/80 bg-cream"
                >
                  <img src={image.url} alt={`Product image ${index + 1}`} className="h-full w-full object-cover" />
                  {index === 0 && (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-gold">
                      <Star className="h-3 w-3" fill="currentColor" /> Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-ink shadow-soft transition hover:bg-red-600 hover:text-white"
                    aria-label={`Remove image ${index + 1}`}
                    title="Remove image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => makeCover(index)}
                      className="absolute inset-x-2 bottom-2 translate-y-2 rounded-full bg-white/95 py-1.5 text-[11px] font-bold text-ink opacity-0 shadow-soft transition group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
                    >
                      Make cover
                    </button>
                  )}
                </div>
              ))}

              {!atImageLimit && (
                <label
                  className={cn(
                    'flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-cream/40 px-3 text-center transition hover:border-gold hover:bg-gold-50/50',
                    uploading && 'pointer-events-none opacity-70'
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALLOWED_TYPES.join(',')}
                    multiple
                    className="sr-only"
                    disabled={uploading}
                    onChange={(event) => handleFiles(event.target.files)}
                  />
                  {uploading ? (
                    <>
                      <Loader2 className="h-7 w-7 animate-spin text-gold-600" />
                      <span className="text-xs font-bold text-ink">Uploading… {progress}%</span>
                      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-ink/10">
                        <span
                          className="block h-full rounded-full bg-gold-500 transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-gold-700 shadow-soft">
                        <Upload className="h-5 w-5" />
                      </span>
                      <span className="text-xs font-bold text-ink">Upload images</span>
                      <span className="text-[11px] leading-snug text-muted">Click to browse your device</span>
                    </>
                  )}
                </label>
              )}
            </div>

            <div className="mt-4">
              {urlOpen ? (
                <div className="rounded-2xl border border-line/80 bg-cream/40 p-4">
                  <label htmlFor="image-url" className="block text-sm font-semibold text-ink">
                    Add an image from a URL
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="image-url"
                      type="url"
                      value={urlInput}
                      onChange={(event) => {
                        setUrlInput(event.target.value);
                        setUrlError('');
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addImageUrl();
                        }
                      }}
                      placeholder="https://example.com/image.jpg"
                      className="h-11 flex-1 rounded-xl border border-line bg-white px-4 text-sm text-ink placeholder:text-ink-300 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40"
                    />
                    <div className="flex gap-2">
                      <Button variant="primary" size="md" onClick={addImageUrl}>
                        Add image
                      </Button>
                      <Button
                        variant="ghost"
                        size="md"
                        onClick={() => {
                          setUrlOpen(false);
                          setUrlInput('');
                          setUrlError('');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                  {urlError && <p className="mt-2 text-xs font-medium text-red-600">{urlError}</p>}
                  <p className="mt-2 text-xs text-muted">
                    External URLs are used as-is and are not stored on Cloudinary.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setUrlOpen(true)}
                  disabled={atImageLimit}
                  className="inline-flex items-center gap-2 text-xs font-bold text-gold-700 underline-offset-4 transition hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" /> Or add an image from a URL
                </button>
              )}
            </div>
          </section>

          {/* Variants */}
          <section className="card-lux p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-ink">Options &amp; stock</h3>
                <p className="mt-1 text-sm text-muted">
                  Every product needs at least one option. Stock is tracked per option and updates live for shoppers.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={addVariant}>
                <Plus className="h-3.5 w-3.5" /> Add option
              </Button>
            </div>

            {errors.variants && (
              <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">{errors.variants}</p>
            )}

            <div className="mt-5 hidden gap-3 px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted md:grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_110px_140px_40px]">
              <span>Option label</span>
              <span>SKU (optional)</span>
              <span>Stock</span>
              <span>Price override (₦)</span>
              <span />
            </div>

            <div className="mt-2 space-y-3 md:mt-2">
              {form.variants.map((variant, index) => (
                <div
                  key={variant.key}
                  className="grid gap-3 rounded-2xl border border-line/70 bg-cream/30 p-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_110px_140px_40px] md:items-start md:border-0 md:bg-transparent md:p-0"
                >
                  <div data-field={`variants.${index}.label`}>
                    <Input
                      aria-label={`Option ${index + 1} label`}
                      placeholder="Label — e.g. UK 10, Red, 50ml"
                      value={variant.label}
                      onChange={(event) => updateVariant(index, 'label', event.target.value)}
                      error={errors[`variants.${index}.label`]}
                      maxLength={60}
                    />
                  </div>
                  <div data-field={`variants.${index}.sku`}>
                    <Input
                      aria-label={`Option ${index + 1} SKU`}
                      placeholder="SKU (optional)"
                      value={variant.sku}
                      onChange={(event) => updateVariant(index, 'sku', event.target.value)}
                      error={errors[`variants.${index}.sku`]}
                      maxLength={60}
                    />
                  </div>
                  <div data-field={`variants.${index}.stock`}>
                    <Input
                      aria-label={`Option ${index + 1} stock`}
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      placeholder="Stock"
                      value={variant.stock}
                      onChange={(event) => updateVariant(index, 'stock', event.target.value)}
                      error={errors[`variants.${index}.stock`]}
                    />
                  </div>
                  <div data-field={`variants.${index}.price`}>
                    <Input
                      aria-label={`Option ${index + 1} price override`}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder="Same as base"
                      value={variant.price}
                      onChange={(event) => updateVariant(index, 'price', event.target.value)}
                      error={errors[`variants.${index}.price`]}
                    />
                  </div>
                  <div className="flex justify-end md:justify-center md:pt-1.5">
                    <button
                      type="button"
                      onClick={() => removeVariant(index)}
                      disabled={form.variants.length <= 1}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label={`Remove option ${index + 1}`}
                      title={form.variants.length <= 1 ? 'At least one option is required' : 'Remove option'}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted">
              Leave <span className="font-semibold text-ink-600">Price override</span> blank to charge the base price
              {form.price ? ` of ${formatNaira(Number(form.price))}` : ''}. Use it when a larger size or premium option costs
              more. Total stock across all options:{' '}
              <span className="font-bold text-ink">{totalStock}</span>.
            </p>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="h-fit space-y-6 xl:sticky xl:top-24">
          <section className="card-lux p-5 sm:p-6">
            <h3 className="font-display text-xl font-semibold text-ink">Publish</h3>
            <p className="mt-1 text-sm text-muted">Control how this product appears in your store.</p>

            <div className="mt-5 space-y-4">
              <div className="flex items-start justify-between gap-4 rounded-xl bg-cream/50 p-3.5">
                <div>
                  <p className="text-sm font-bold text-ink">Visible in store</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {form.isPublished ? 'Shoppers can find and buy this product.' : 'Hidden — only visible here in admin.'}
                  </p>
                </div>
                <Toggle
                  checked={form.isPublished}
                  onChange={(value) => setField('isPublished', value)}
                  label="Visible in store"
                />
              </div>

              <div className="flex items-start justify-between gap-4 rounded-xl bg-cream/50 p-3.5">
                <div>
                  <p className="text-sm font-bold text-ink">Feature on homepage</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    Featured products appear in the homepage edit.
                  </p>
                </div>
                <Toggle
                  checked={form.isFeatured}
                  onChange={(value) => setField('isFeatured', value)}
                  label="Feature on homepage"
                />
              </div>
            </div>

            <dl className="mt-5 space-y-2 border-t border-line/70 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Total stock</dt>
                <dd className="font-bold text-ink">{totalStock} units</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Options</dt>
                <dd className="font-bold text-ink">{form.variants.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Images</dt>
                <dd className="font-bold text-ink">
                  {form.images.length}/{MAX_IMAGES}
                </dd>
              </div>
            </dl>
          </section>

          <div className="flex flex-col gap-3">
            <Button type="submit" variant="primary" size="lg" fullWidth loading={mutation.isPending} disabled={uploading}>
              <Save className="h-4 w-4" />
              {mutation.isPending ? 'Saving…' : isNew ? 'Create product' : 'Save changes'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              fullWidth
              disabled={mutation.isPending}
              onClick={() => navigate('/admin/products')}
            >
              Cancel
            </Button>
            {uploading && (
              <p className="text-center text-xs font-semibold text-gold-700">
                Please wait for the upload to finish before saving.
              </p>
            )}
          </div>

          <p className="px-2 text-center text-[11px] leading-relaxed text-muted">
            {isNew
              ? 'New uploads that are not saved are removed automatically.'
              : 'Removing an image and saving deletes it from Cloudinary.'}
          </p>
        </aside>
      </div>
    </form>
  );
}
