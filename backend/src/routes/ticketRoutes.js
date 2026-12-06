import { Router } from 'express'
import { listar, detalhar, criar } from '../controllers/ticketController.js'
import { alterarStatus, alterarPrioridade, atribuirTecnico } from '../controllers/ticketFlowController.js'
import { comentar } from '../controllers/commentController.js'
import { enviarAnexo, baixarAnexo } from '../controllers/attachmentController.js'
import { autenticar, exigirPerfil } from '../middlewares/auth.js'
import { carregarChamado, exigirParticipacao } from '../middlewares/chamado.js'
import { upload } from '../config/upload.js'

const router = Router()

router.use(autenticar)

router.get('/', listar)
router.get('/:id', detalhar)

router.post('/', exigirPerfil('cliente'), criar)

router.patch('/:id/status', alterarStatus)
router.patch('/:id/prioridade', exigirPerfil('tecnico', 'admin'), alterarPrioridade)
router.patch('/:id/tecnico', exigirPerfil('tecnico', 'admin'), atribuirTecnico)

router.post('/:id/comentarios', carregarChamado, exigirParticipacao, comentar)
router.post('/:id/anexos', carregarChamado, exigirParticipacao, upload.single('arquivo'), enviarAnexo)
router.get('/:id/anexos/:anexoId', carregarChamado, baixarAnexo)

export default router