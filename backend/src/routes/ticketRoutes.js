import { Router } from 'express'
import { listar, detalhar, criar } from '../controllers/ticketController.js'
import { alterarStatus, alterarPrioridade, atribuirTecnico } from '../controllers/ticketFlowController.js'
import { autenticar, exigirPerfil } from '../middlewares/auth.js'

const router = Router()

router.use(autenticar)

router.get('/', listar)
router.get('/:id', detalhar)

router.post('/', exigirPerfil('cliente'), criar)

router.patch('/:id/status', alterarStatus)
router.patch('/:id/prioridade', exigirPerfil('tecnico', 'admin'), alterarPrioridade)
router.patch('/:id/tecnico', exigirPerfil('tecnico', 'admin'), atribuirTecnico)

export default router