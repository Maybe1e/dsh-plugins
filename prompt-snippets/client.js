/**
 * Prompt snippets — a composer toolbar button that opens a menu of saved
 * prompt templates and inserts the chosen one into the message draft.
 *
 * Client half of @local/prompt-snippets. Plain JavaScript (no JSX):
 * elements are built with React.createElement. Styles render as a React
 * <style> element so unmounting removes them. The snippet library lives in
 * this browser's localStorage; the library is per machine, not per session.
 */
window.__ModuleLoader__.load({
  id: '@local/prompt-snippets',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useRef, useEffect } = React

    // createPortal keeps the menu above the docked composer's overflow
    // clipping; when react-dom is unavailable the menu renders inline instead.
    let createPortal = null
    try {
      const dom = require('react-dom')
      if (dom && typeof dom.createPortal === 'function') createPortal = dom.createPortal
    } catch (_error) {
      createPortal = null
    }

    const NS = 'prompt-snippets'
    const STORE_KEY = 'dsh.prompt-snippets.v1'

    const DICTS = {
      en: {
        'button.aria': 'Insert a saved prompt',
        'menu.aria': 'Saved prompts',
        'menu.title': 'Prompt snippets',
        'manage': 'Manage',
        'done': 'Done',
        'add': 'Add prompt',
        'save': 'Save',
        'cancel': 'Cancel',
        'edit.aria.named': 'Edit "{title}"',
        'delete.aria.named': 'Delete "{title}"',
        'confirmDelete': 'Confirm',
        'discard.title': 'Discard unsaved changes?',
        'discard.yes': 'Discard',
        'discard.keep': 'Keep editing',
        'title.placeholder': 'Title',
        'content.placeholder': 'Prompt content',
        'empty': 'No prompts yet',
        'empty.hint': 'Use "Add prompt" to create one.',
      },
      zh: {
        'button.aria': '插入常用 Prompt',
        'menu.aria': '常用 Prompt 列表',
        'menu.title': '常用 Prompt',
        'manage': '管理',
        'done': '完成',
        'add': '添加 Prompt',
        'save': '保存',
        'cancel': '取消',
        'edit.aria.named': '编辑「{title}」',
        'delete.aria.named': '删除「{title}」',
        'confirmDelete': '确认删除',
        'discard.title': '放弃未保存的修改?',
        'discard.yes': '放弃',
        'discard.keep': '继续编辑',
        'title.placeholder': '标题',
        'content.placeholder': 'Prompt 内容',
        'empty': '还没有 Prompt',
        'empty.hint': '点「添加 Prompt」新建一个。',
      },
    }
    const FALLBACK = DICTS.en

    const DEFAULT_SNIPPETS = [
      {
        id: 'seed-agent-loop',
        title: '闭环开发',
        content: '实现功能时,请自主设定一些 agent,按照「设计 → 实现 → 验证 → 测试 → 反馈」的闭环推进,每个环节完成后自检并给出结论。全部确认无误后,先向我确认是否更新 README、提交 git、发版更新;未经我确认,不要执行这三项操作。',
      },
      {
        id: 'seed-code-review',
        title: '代码审查',
        content: '请审查本次改动:找出潜在 bug、缺失的边界条件、命名与可读性问题,按严重程度排序并给出具体修改建议;先不要改代码。',
      },
      {
        id: 'seed-concise',
        title: '简洁回答',
        content: '请用简洁的要点回答:先给结论,再给关键依据;避免冗长铺垫和重复。',
      },
    ]

    function readLibrary() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY)
        if (raw === null) {
          writeLibrary(DEFAULT_SNIPPETS)
          return DEFAULT_SNIPPETS.map(item => ({ ...item }))
        }
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) throw new Error('unexpected library shape')
        const seen = new Set()
        const items = []
        for (const item of parsed) {
          if (item === null || typeof item !== 'object') continue
          if (typeof item.id !== 'string' || typeof item.title !== 'string' || typeof item.content !== 'string') continue
          if (seen.has(item.id)) continue
          seen.add(item.id)
          items.push({ id: item.id, title: item.title, content: item.content })
        }
        return items
      } catch (_error) {
        return DEFAULT_SNIPPETS.map(item => ({ ...item }))
      }
    }

    function writeLibrary(items) {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(items))
      } catch (_error) {
        // Storage may be unavailable (private mode, quota); the session keeps working in memory.
      }
    }

    function newId() {
      return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
    }

    const SELECT_DRAFT_FULLNESS = state => (state.draft.trim() === '' ? 'empty' : 'full')
    const SELECT_PHASE = state => state.phase
    const SELECT_DRAFT_LENGTH = state => state.draft.length

    const MENU_WIDTH = 320

    const CSS = [
      '.dsh-ps-root { position: relative; display: inline-flex; }',
      '.dsh-ps-trigger {',
      '  display: flex; align-items: center; justify-content: center;',
      '  height: 28px; min-width: 28px; padding: 0 6px; border: none;',
      '  border-radius: var(--dsw-radius-sm); background: transparent;',
      '  color: var(--dsw-alias-label-secondary); cursor: pointer; outline: none;',
      '}',
      '@media (hover: hover) {',
      '  .dsh-ps-trigger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }',
      '}',
      '.dsh-ps-trigger:focus-visible {',
      '  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));',
      '}',
      '.dsh-ps-trigger:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }',
      // Glass popover material matching the host Menu surfaces
      // (--dsw-menu-surface-fill + blur), so it reads as the same family of
      // dropdowns instead of a flat opaque panel.
      '.dsh-ps-menu {',
      '  position: fixed; z-index: 1100; box-sizing: border-box;',
      '  width: ' + MENU_WIDTH + 'px; max-width: calc(100vw - 24px);',
      '  max-height: min(380px, calc(100dvh - 96px));',
      '  display: flex; flex-direction: column; padding: 4px;',
      '  border: 0; border-radius: var(--dsw-radius-md, 10px);',
      '  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-overlay));',
      '  backdrop-filter: blur(40px); -webkit-backdrop-filter: blur(40px);',
      '  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);',
      '  box-shadow: var(--dsw-elevation-prominent);',
      '  color: var(--dsw-alias-label-primary); outline: none;',
      '}',
      '.dsh-ps-menuInline { position: absolute; bottom: calc(100% + 6px); left: 0; }',
      '.dsh-ps-head {',
      '  display: flex; align-items: center; gap: 5px;',
      '  padding: 6px 8px 4px; font-size: 12px; line-height: 16px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dsh-ps-list { display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }',
      '.dsh-ps-row {',
      '  display: flex; align-items: flex-start; gap: 6px; width: 100%;',
      '  padding: 0; border-radius: var(--dsw-radius-md);',
      '  color: var(--dsw-alias-label-primary); text-align: left;',
      '}',
      '.dsh-ps-rowHit {',
      '  flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;',
      '  padding: 6px 8px; border: none; border-radius: var(--dsw-radius-md);',
      '  background: transparent; color: inherit; text-align: left; cursor: pointer; font: inherit;',
      '}',
      '@media (hover: hover) {',
      '  .dsh-ps-rowHit:hover { background: rgba(74, 158, 255, 0.12); }',
      '}',
      '.dsh-ps-rowHit:focus-visible {',
      '  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline: none;',
      '}',
      '.dsh-ps-rowTitle { font-size: 13px; line-height: 18px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dsh-ps-rowPreview {',
      '  font-size: 12px; line-height: 17px; color: var(--dsw-alias-label-secondary);',
      '  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;',
      '  overflow: hidden; word-break: break-word;',
      '}',
      '.dsh-ps-del {',
      '  flex: 0 0 auto; width: 26px; height: 26px; margin: 4px 4px 0 0;',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  border: none; border-radius: var(--dsw-radius-sm); background: transparent;',
      '  color: var(--dsw-alias-label-secondary); cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .dsh-ps-del:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-state-error-primary); }',
      '}',
      '.dsh-ps-confirmGroup { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 2px; margin: 4px 4px 0 0; }',
      '.dsh-ps-confirmBtn {',
      '  padding: 3px 6px; border: none; border-radius: var(--dsw-radius-sm);',
      '  background: transparent; font-size: 12px; line-height: 16px; cursor: pointer;',
      '}',
      '.dsh-ps-confirmYes { color: var(--dsw-alias-state-error-primary); }',
      '.dsh-ps-confirmNo { color: var(--dsw-alias-label-secondary); }',
      '@media (hover: hover) {',
      '  .dsh-ps-confirmBtn:hover { background: var(--dsw-alias-interactive-bg-hover); }',
      '}',
      '.dsh-ps-discard {',
      '  display: flex; align-items: center; gap: 4px; margin: 2px 4px;',
      '  padding: 4px 6px; border-radius: var(--dsw-radius-md);',
      '  background: var(--dsw-alias-interactive-bg-hover);',
      '  font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-secondary);',
      '}',
      '.dsh-ps-discardText { flex: 1; min-width: 0; }',
      '.dsh-ps-foot {',
      '  display: flex; justify-content: flex-end; gap: 4px;',
      '  margin-top: 4px; padding: 4px 4px 2px;',
      '  border-top: 1px solid var(--dsw-alias-border-l2);',
      '}',
      '.dsh-ps-footBtn {',
      '  padding: 4px 8px; border: none; border-radius: var(--dsw-radius-sm);',
      '  background: transparent; color: var(--dsw-alias-label-secondary);',
      '  font-size: 12px; line-height: 16px; cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .dsh-ps-footBtn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }',
      '}',
      '.dsh-ps-footBtnPrimary { color: #4A9EFF; font-weight: 600; }',
      '@media (hover: hover) {',
      '  .dsh-ps-footBtnPrimary:hover { color: #4A9EFF; }',
      '}',
      '.dsh-ps-footBtn:disabled { opacity: 0.5; cursor: default; }',
      '.dsh-ps-empty { padding: 14px 8px; text-align: center; }',
      '.dsh-ps-emptyTitle { font-size: 13px; line-height: 18px; color: var(--dsw-alias-label-secondary); }',
      '.dsh-ps-emptyHint { margin-top: 2px; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }',
      '.dsh-ps-form { display: flex; flex-direction: column; gap: 6px; padding: 4px; }',
      '.dsh-ps-input, .dsh-ps-textarea {',
      '  box-sizing: border-box; width: 100%; padding: 6px 8px;',
      '  border: 1px solid var(--dsw-alias-border-l2);',
      '  border-radius: var(--dsw-radius-md);',
      '  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);',
      '  font-family: inherit; font-size: 13px; line-height: 18px; outline: none;',
      '}',
      '.dsh-ps-input:focus, .dsh-ps-textarea:focus { border-color: #4A9EFF; }',
      '.dsh-ps-textarea { min-height: 96px; resize: vertical; }',
      '.dsh-ps-invalid { border-color: var(--dsw-alias-state-error-primary); }',
    ].join('\n')

    // Azure #4A9EFF matches the companion @local/hardware-monitor plugin's
    // icon palette so both plugins read as one family.
    const SPARKLE_ICON = h('svg', {
      width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true,
      style: { display: 'block', flex: '0 0 auto' },
    },
      h('path', {
        d: 'M8 1.5C8.7 5.3 10.7 7.3 14.5 8C10.7 8.7 8.7 10.7 8 14.5C7.3 10.7 5.3 8.7 1.5 8C5.3 7.3 7.3 5.3 8 1.5Z',
        fill: '#4A9EFF',
      }),
      h('path', {
        d: 'M12.6 1.6C12.8 2.9 13.3 3.4 14.6 3.6C13.3 3.8 12.8 4.3 12.6 5.6C12.4 4.3 11.9 3.8 10.6 3.6C11.9 3.4 12.4 2.9 12.6 1.6Z',
        fill: '#4A9EFF', fillOpacity: 0.55,
      }),
    )

    const TRASH_ICON = h('svg', {
      width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true,
      style: { display: 'block' },
    },
      h('g', {
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      },
        h('path', { d: 'M3.5 4.5H12.5' }),
        h('path', { d: 'M6.5 4.5V3.3C6.5 3 6.7 2.8 7 2.8H9C9.3 2.8 9.5 3 9.5 3.3V4.5' }),
        h('path', { d: 'M5 4.5L5.6 12.5C5.6 12.9 5.9 13.2 6.3 13.2H9.7C10.1 13.2 10.4 12.9 10.4 12.5L11 4.5' }),
      ),
    )

    function PromptSnippets(props) {
      const inputActions = props.inputActions
      const useInput = props.useInput
      const t = typeof props.t === 'function' ? props.t : (key => FALLBACK[key] ?? key)

      const [open, setOpen] = useState(false)
      const [mode, setMode] = useState('list')
      const [snippets, setSnippets] = useState(readLibrary)
      const [form, setForm] = useState(null)
      const [confirmId, setConfirmId] = useState(null)
      const [discardAsk, setDiscardAsk] = useState(false)
      const [touched, setTouched] = useState({ title: false, content: false })
      const [anchor, setAnchor] = useState(null)

      const rootRef = useRef(null)
      const btnRef = useRef(null)
      const menuRef = useRef(null)
      const titleInputRef = useRef(null)
      const confirmYesRef = useRef(null)

      const hasDraft = useInput(SELECT_DRAFT_FULLNESS)
      const phase = useInput(SELECT_PHASE)
      const draftLength = useInput(SELECT_DRAFT_LENGTH)
      const frozen = phase !== 'plain'

      const formDirty = form !== null
        && (form.title !== form.baseline.title || form.content !== form.baseline.content)

      const closeMenu = () => {
        setOpen(false)
        setMode('list')
        setForm(null)
        setConfirmId(null)
        setDiscardAsk(false)
        setTouched({ title: false, content: false })
      }

      // Escape, outside clicks, and the trigger toggle must not silently drop
      // a dirty edit form; they route through this guard instead.
      const closeGuard = useRef(null)
      closeGuard.current = () => {
        if (mode === 'edit' && formDirty) {
          setDiscardAsk(true)
          return false
        }
        closeMenu()
        return true
      }

      const placeMenu = () => {
        const el = btnRef.current
        if (el === null || typeof window === 'undefined') return
        const rect = el.getBoundingClientRect()
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - MENU_WIDTH - 8))
        setAnchor({ left, bottom: window.innerHeight - rect.top + 8 })
      }

      useEffect(() => {
        if (!open) return undefined
        const reposition = () => { placeMenu() }
        window.addEventListener('resize', reposition)
        window.addEventListener('scroll', reposition, true)
        return () => {
          window.removeEventListener('resize', reposition)
          window.removeEventListener('scroll', reposition, true)
        }
      }, [open])

      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          const target = event.target
          if (rootRef.current !== null && rootRef.current.contains(target)) return
          if (menuRef.current !== null && menuRef.current.contains(target)) return
          closeGuard.current()
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          if (discardAsk) {
            setDiscardAsk(false)
            return
          }
          if (closeGuard.current()) btnRef.current?.focus()
        }
        document.addEventListener('mousedown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('mousedown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [open, discardAsk])

      useEffect(() => {
        if (mode === 'edit' && titleInputRef.current !== null) titleInputRef.current.focus()
      }, [mode])

      // The trash button unmounts when its confirm pair replaces it; move the
      // keyboard to the confirm button so Tab does not restart at the page top.
      useEffect(() => {
        if (confirmId !== null && confirmYesRef.current !== null) confirmYesRef.current.focus()
      }, [confirmId])

      // Keep two open windows' libraries in sync when one side edits.
      useEffect(() => {
        const onStorage = (event) => {
          if (event.key === STORE_KEY) setSnippets(readLibrary())
        }
        window.addEventListener('storage', onStorage)
        return () => window.removeEventListener('storage', onStorage)
      }, [])

      const updateLibrary = (next) => {
        setSnippets(next)
        writeLibrary(next)
      }

      const insertSnippet = (snippet) => {
        // Dismiss first: picking an entry always closes the menu, whatever
        // happens to the insertion below.
        closeMenu()
        try {
          if (hasDraft !== 'full') {
            // Empty draft: write it directly. The host's setDraft path owns
            // paragraph creation and caret placement; span-mapped insertion
            // into a never-focused empty editor is not a safe assumption.
            inputActions.setDraft(snippet.content)
            inputActions.focus()
            return
          }
          const span = inputActions.captureInsertion()
          const collapsedAtEnd = span.start === span.end && span.start === draftLength
          // Separate appended snippets with a blank line only when the caret
          // sits at the end of existing text; anywhere else the caret wins.
          const body = collapsedAtEnd ? '\n\n' + snippet.content : snippet.content
          let inserted = false
          try {
            inserted = inputActions.insertText(body, span)
            if (!inserted) inserted = inputActions.insertText(body, inputActions.captureInsertion())
          } catch (_error) {
            inserted = false
          }
          // A non-empty draft that refuses both insertion attempts keeps its
          // text untouched; rewriting it would risk the user's own words.
          inputActions.focus()
        } catch (_error) {
          // The draft stays untouched; the menu is already dismissed.
        }
      }

      const startEdit = (snippet) => {
        setConfirmId(null)
        setTouched({ title: false, content: false })
        setForm({
          id: snippet.id, title: snippet.title, content: snippet.content,
          baseline: { title: snippet.title, content: snippet.content },
        })
        setMode('edit')
      }

      const startAdd = () => {
        setConfirmId(null)
        setTouched({ title: false, content: false })
        setForm({ id: null, title: '', content: '', baseline: { title: '', content: '' } })
        setMode('edit')
      }

      const saveForm = () => {
        if (form === null) return
        const title = form.title.trim()
        const content = form.content.trim()
        if (title === '' || content === '') return
        const next = form.id === null
          ? [...snippets, { id: newId(), title, content }]
          : snippets.map(item => (item.id === form.id ? { ...item, title, content } : item))
        updateLibrary(next)
        setForm(null)
        setMode('manage')
      }

      const removeSnippet = (id) => {
        updateLibrary(snippets.filter(item => item.id !== id))
        setConfirmId(null)
        menuRef.current?.focus()
      }

      const renderListRows = () => {
        if (snippets.length === 0) {
          return h('div', { className: 'dsh-ps-empty' },
            h('div', { className: 'dsh-ps-emptyTitle' }, t('empty')),
            h('div', { className: 'dsh-ps-emptyHint' }, t('empty.hint')),
          )
        }
        return h('div', { className: 'dsh-ps-list', role: 'group', 'aria-label': t('menu.aria') },
          snippets.map(item => (
            mode === 'manage'
              ? h('div', { className: 'dsh-ps-row', key: item.id },
                  h('button', {
                    type: 'button', className: 'dsh-ps-rowHit',
                    onClick: () => startEdit(item),
                  },
                    h('span', { className: 'dsh-ps-rowTitle' }, item.title),
                    h('span', { className: 'dsh-ps-rowPreview' }, item.content),
                  ),
                  confirmId === item.id
                    ? h('span', { className: 'dsh-ps-confirmGroup' },
                        h('button', {
                          ref: confirmYesRef, type: 'button',
                          className: 'dsh-ps-confirmBtn dsh-ps-confirmYes',
                          onClick: () => removeSnippet(item.id),
                        }, t('confirmDelete')),
                        h('button', {
                          type: 'button', className: 'dsh-ps-confirmBtn dsh-ps-confirmNo',
                          onClick: () => { setConfirmId(null); menuRef.current?.focus() },
                        }, t('cancel')),
                      )
                    : h('button', {
                        type: 'button', className: 'dsh-ps-del',
                        'aria-label': t('delete.aria.named', { title: item.title }),
                        onClick: () => setConfirmId(item.id),
                      }, TRASH_ICON),
                )
              : h('button', {
                  type: 'button', key: item.id, className: 'dsh-ps-rowHit',
                  disabled: frozen, title: item.title,
                  onClick: () => insertSnippet(item),
                },
                  h('span', { className: 'dsh-ps-rowTitle' }, item.title),
                  h('span', { className: 'dsh-ps-rowPreview' }, item.content),
                )
          )),
        )
      }

      const renderForm = () => {
        const titleInvalid = touched.title && form.title.trim() === ''
        const contentInvalid = touched.content && form.content.trim() === ''
        const saveInvalid = form.title.trim() === '' || form.content.trim() === ''
        return h('div', { className: 'dsh-ps-form' },
          h('input', {
            ref: titleInputRef,
            className: 'dsh-ps-input' + (titleInvalid ? ' dsh-ps-invalid' : ''),
            type: 'text', value: form.title, placeholder: t('title.placeholder'),
            'aria-label': t('title.placeholder'), maxLength: 80,
            onChange: event => setForm({ ...form, title: event.target.value }),
            onBlur: () => setTouched(prev => ({ ...prev, title: true })),
            onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); saveForm() } },
          }),
          h('textarea', {
            className: 'dsh-ps-textarea' + (contentInvalid ? ' dsh-ps-invalid' : ''),
            value: form.content, placeholder: t('content.placeholder'),
            'aria-label': t('content.placeholder'),
            onChange: event => setForm({ ...form, content: event.target.value }),
            onBlur: () => setTouched(prev => ({ ...prev, content: true })),
          }),
          discardAsk
            ? h('div', { className: 'dsh-ps-discard', role: 'alert' },
                h('span', { className: 'dsh-ps-discardText' }, t('discard.title')),
                h('button', {
                  type: 'button', className: 'dsh-ps-confirmBtn dsh-ps-confirmYes',
                  onClick: () => closeMenu(),
                }, t('discard.yes')),
                h('button', {
                  type: 'button', className: 'dsh-ps-confirmBtn dsh-ps-confirmNo',
                  onClick: () => setDiscardAsk(false),
                }, t('discard.keep')),
              )
            : null,
          h('div', { className: 'dsh-ps-foot' },
            h('button', {
              type: 'button', className: 'dsh-ps-footBtn',
              onClick: () => {
                if (formDirty) { setDiscardAsk(true); return }
                setForm(null)
                setMode('manage')
              },
            }, t('cancel')),
            h('button', {
              type: 'button', className: 'dsh-ps-footBtn dsh-ps-footBtnPrimary',
              disabled: saveInvalid, onClick: saveForm,
            }, t('save')),
          ),
        )
      }

      const renderMenuBody = () => {
        if (mode === 'edit' && form !== null) return renderForm()
        return h(React.Fragment, null,
          h('div', { className: 'dsh-ps-head' },
            h('svg', {
              width: 12, height: 12, viewBox: '0 0 16 16', 'aria-hidden': true,
              style: { display: 'block', flex: '0 0 auto' },
            },
              h('path', {
                d: 'M8 1.5C8.7 5.3 10.7 7.3 14.5 8C10.7 8.7 8.7 10.7 8 14.5C7.3 10.7 5.3 8.7 1.5 8C5.3 7.3 7.3 5.3 8 1.5Z',
                fill: '#4A9EFF',
              }),
            ),
            t('menu.title'),
          ),
          renderListRows(),
          h('div', { className: 'dsh-ps-foot' },
            mode === 'manage'
              ? h(React.Fragment, null,
                  h('button', { type: 'button', className: 'dsh-ps-footBtn', onClick: startAdd }, t('add')),
                  h('button', {
                    type: 'button', className: 'dsh-ps-footBtn dsh-ps-footBtnPrimary',
                    onClick: () => { setMode('list'); setConfirmId(null) },
                  }, t('done')),
                )
              : h('button', {
                  type: 'button', className: 'dsh-ps-footBtn',
                  onClick: () => { setMode('manage'); setConfirmId(null) },
                }, t('manage')),
          ),
        )
      }

      const menu = h('div', {
        ref: menuRef,
        tabIndex: -1,
        className: createPortal === null ? 'dsh-ps-menu dsh-ps-menuInline' : 'dsh-ps-menu',
        style: anchor !== null && createPortal !== null
          ? { left: anchor.left + 'px', bottom: anchor.bottom + 'px' }
          : undefined,
        'aria-label': t('menu.aria'),
      }, renderMenuBody())

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { ref: rootRef, className: 'dsh-ps-root' },
          h('button', {
            ref: btnRef,
            type: 'button',
            className: 'dsh-ps-trigger',
            disabled: frozen,
            'aria-label': t('button.aria'),
            title: t('button.aria'),
            'aria-haspopup': 'true',
            'aria-expanded': open,
            onClick: () => {
              if (open) {
                closeGuard.current()
              } else {
                placeMenu()
                setOpen(true)
              }
            },
          }, SPARKLE_ICON),
          open && (createPortal !== null ? createPortal(menu, document.body) : menu),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS))
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left', id: 'prompt-snippets', order: 10, locale: NS,
        }, PromptSnippets))
      },
    }
  },
})