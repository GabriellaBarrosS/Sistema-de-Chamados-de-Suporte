import { Router } from 'express'
import { listar, criar, atualizar, excluir } from '../controllers/categoryController.js'
import { autenticar, exigirPerfil } from '../middlewares/auth.js'

const router = Router()

router.use(autenticar)

router.get('/', listar)
router.post('/', exigirPerfil('admin'), criar)
router.put('/:id', exigirPerfil('admin'), atualizar)
router.delete('/:id', exigirPerfil('admin'), excluir)

export default router