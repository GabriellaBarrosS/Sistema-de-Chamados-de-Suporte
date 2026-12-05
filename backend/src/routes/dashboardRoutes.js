import { Router } from 'express'
import { resumo } from '../controllers/dashboardController.js'
import { autenticar } from '../middlewares/auth.js'

const router = Router()

router.get('/', autenticar, resumo)

export default router