import { Router } from 'express'
import { listar, detalhar, criar } from '../controllers/ticketController.js'
import { autenticar, exigirPerfil } from '../middlewares/auth.js'

const router = Router()

router.use(autenticar)

router.get('/', listar)
router.get('/:id', detalhar)

router.post('/', exigirPerfil('cliente'), criar)

export default router