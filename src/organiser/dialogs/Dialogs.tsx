import { useStore } from '../../store/store'
import { CleanDialog } from './CleanDialog'
import { DownloadDialog } from './DownloadDialog'
import { EditDialog } from './EditDialog'
import { OrganiseDialog } from './OrganiseDialog'
import { PaletteDialog } from './PaletteDialog'
import {
  AddDialog,
  MergeDialog,
  MoveDialog,
  NewFolderDialog,
  ShortcutsDialog,
  SortDialog,
  StartOverDialog,
  TagDialog,
} from './SmallDialogs'

export function Dialogs() {
  const dialog = useStore((s) => s.dialog)
  switch (dialog?.kind) {
    case 'edit':
      return <EditDialog id={dialog.id} />
    case 'new-link':
      return <EditDialog />
    case 'new-folder':
      return <NewFolderDialog />
    case 'move':
      return <MoveDialog ids={dialog.ids} />
    case 'merge':
      return <MergeDialog id={dialog.id} />
    case 'tag':
      return <TagDialog ids={dialog.ids} />
    case 'sort':
      return <SortDialog />
    case 'organise':
      return <OrganiseDialog />
    case 'clean':
      return <CleanDialog />
    case 'download':
      return <DownloadDialog />
    case 'add':
      return <AddDialog />
    case 'palette':
      return <PaletteDialog />
    case 'shortcuts':
      return <ShortcutsDialog />
    case 'start-over':
      return <StartOverDialog />
    default:
      return null
  }
}
