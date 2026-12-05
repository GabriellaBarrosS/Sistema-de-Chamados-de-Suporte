import { Router } from 'express'
import { listar, criar, atualizar, excluir } from '../controllers/userController.js'
import { autenticar, exigirPerfil } from '../middlewares/auth.js'

const router = Router()

router.use(autenticar, exigirPerfil('admin'))

router.get('/', listar)
router.post('/', criar)
router.put('/:id', atualizar)
router.delete('/:id', excluir)

export default router