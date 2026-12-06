import 'dotenv/config'
import app from './app.js'
import { sequelize } from './models/index.js'

const PORT = process.env.PORT || 3000

if (!process.env.JWT_SECRET) {
  console.error('Defina JWT_SECRET no arquivo .env (veja o .env.example).')
  process.exit(1)
}

await sequelize.sync()

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}/api`)
})