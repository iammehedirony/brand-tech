import { Router } from 'express'
import * as controller from '../controllers/catalogController.js'
import { validateRequest } from '../utils/validateRequest.js'
import { productIdSchema, productQuerySchema } from '../validation/catalogSchemas.js'
import { z } from 'zod'

const router = Router()
const slugSchema = z.object({ slug: z.string().trim().min(1) })

router.get('/products/search', validateRequest({ query: productQuerySchema }), controller.searchProducts)
router.get('/products', validateRequest({ query: productQuerySchema }), controller.listProducts)
router.get('/products/slug/:slug', validateRequest({ params: slugSchema }), controller.getProductBySlug)
router.get('/products/:id', validateRequest({ params: productIdSchema }), controller.getProduct)
router.get('/categories', controller.listCategories)
router.get('/categories/:slug', validateRequest({ params: slugSchema }), controller.getCategory)
router.get('/brands', controller.listBrands)
router.get('/brands/:slug', validateRequest({ params: slugSchema }), controller.getBrand)
router.get('/tags', controller.listTags)

export default router
