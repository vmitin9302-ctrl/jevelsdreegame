import Phaser from 'phaser'
import { title } from './content/story'
import { width } from './game/view'
import './ui/style.css'

document.title = title
if (import.meta.env.DEV) console.info(title, Phaser.VERSION, width)
