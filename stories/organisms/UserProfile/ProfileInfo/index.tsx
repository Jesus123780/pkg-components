import Image from 'next/image'
import clsx from 'clsx'
import styles from '../styles.module.css'
import { SkeletonProfile } from '../Skeleton'

export const ProfileInfo = ({
  dataForm = {},
  editingAddress = false,
  asEdited = false,
  editingDataProfile = false,
  editingProfile = false,
  loadingSubmit = false,
  loading = true,
  handleProfileEditClick = () => { return null },
  handleAddressEditClick = () => { return null },
  handleProfileDataEditClick = () => { return null },
  onChange = () => { return null }
}) => {
  const label = editingDataProfile ? 'Guardar' : 'Editar'
  const labelProfile = (editingProfile ? 'Guardar' : 'Editar')
  if (loading) return <SkeletonProfile />
  return (
    <div>
      <div className={styles.section}>
        <div className={styles.identity}>
          <div className={styles.avatar}>
            <Image
              src='/images/DEFAULTBANNER.png'
              alt='Profile Image'
              width={200}
              height={200}
              objectFit='contain'
            />
          </div>
          <div className={styles.info}>
            <button className={clsx(styles.edit, editingProfile && styles.editing)}
              style={(asEdited && editingProfile) ? { backgroundColor: 'var(--color-primary-red)' } : {}}
              disabled={loadingSubmit}
              onClick={handleProfileEditClick}
            >
              {loadingSubmit ? 'Cargando' : labelProfile}
              <svg width='30' height='30' viewBox='0 0 21 21' fill='none' xmlns='http://www.w3.org/2000/svg'>
                <path d='M11.6024 3.14982L4.41868 10.7536C4.14743 11.0423 3.88493 11.6111 3.83243 12.0048L3.50868 14.8398C3.39493 15.8636 4.12993 16.5636 5.14493 16.3886L7.96243 15.9073C8.35618 15.8373 8.90743 15.5486 9.17868 15.2511L16.3624 7.64732C17.6049 6.33482 18.1649 4.83857 16.2312 3.00982C14.3062 1.19857 12.8449 1.83732 11.6024 3.14982Z' stroke={editingProfile ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
                <path d='M10.4033 4.41797C10.7796 6.83297 12.7396 8.67922 15.1721 8.92422' stroke={editingProfile ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
                <path d='M2.625 19.25H18.375' stroke={editingProfile ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
              </svg>
            </button>

            <label className={styles.label}>Username</label>
            {editingProfile
              ? <input className={styles.input}
                name='username'
                onChange={onChange}
                value={dataForm?.username || ''}
                type='text'
              />
              : <p className={styles.value}>
                {dataForm?.username}
              </p>
            }

            <label className={styles.label}>Email</label>
            <p className={styles.value}>
              {dataForm?.email}
            </p>
          </div>
        </div>

      </div>

      <div className={styles.section}>
        <h2 className={styles.title}>
          Mi perfil
        </h2>
        <h2 className={styles.title}>
          Información personal
        </h2>
        <button className={clsx(styles.edit, editingDataProfile && styles.editing)}
          disabled={loadingSubmit}
          onClick={handleProfileDataEditClick}
        >
          {loadingSubmit ? 'Cargando' : label}
          <svg width='30' height='30' viewBox='0 0 21 21' fill='none' xmlns='http://www.w3.org/2000/svg'>
            <path d='M11.6024 3.14982L4.41868 10.7536C4.14743 11.0423 3.88493 11.6111 3.83243 12.0048L3.50868 14.8398C3.39493 15.8636 4.12993 16.5636 5.14493 16.3886L7.96243 15.9073C8.35618 15.8373 8.90743 15.5486 9.17868 15.2511L16.3624 7.64732C17.6049 6.33482 18.1649 4.83857 16.2312 3.00982C14.3062 1.19857 12.8449 1.83732 11.6024 3.14982Z' stroke={editingDataProfile ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
            <path d='M10.4033 4.41797C10.7796 6.83297 12.7396 8.67922 15.1721 8.92422' stroke={editingDataProfile ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
            <path d='M2.625 19.25H18.375' stroke={editingDataProfile ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
          </svg>
        </button>
        <>
          <label className={styles.label}>Primer Nombre</label>
          {editingDataProfile
            ? (
            <input className={styles.input}
              name='username'
              onChange={onChange}
              value={dataForm?.username || ''}
              type='text'
            />
              )
            : (
            <p className={styles.value}>
              {dataForm?.username}
            </p>
              )}

          <label className={styles.label}>Apellido</label>
          {editingDataProfile
            ? (
            <input className={styles.input}
              name='lastName'
              onChange={onChange}
              type='text'
              value={dataForm?.lastName || ''}
            />
              )
            : (
            <p className={styles.value}>
              {dataForm?.lastName}
            </p>
              )}

          <label className={styles.label}>Teléfono</label>
          {editingDataProfile
            ? (
            <input className={styles.input}
              type='tel'
              name='upPhone'
              onChange={onChange}
              title='Número de Teléfono'
              value={dataForm?.upPhone || ''}
            />
              )
            : (
            <p className={styles.value}>
              {dataForm?.upPhone}
            </p>
              )}

          <label className={styles.label}>Email</label>
          <p className={styles.value}>
            {dataForm?.email}
          </p>
        </>

      </div>

      <div className={styles.section}>
        <button className={clsx(styles.edit, editingAddress && styles.editing)} disabled={loadingSubmit} onClick={handleAddressEditClick}>
          {loadingSubmit ? 'Cargando' : (editingAddress ? 'Guardar' : 'Editar')}
          <svg width='30' height='30' viewBox='0 0 21 21' fill='none' xmlns='http://www.w3.org/2000/svg'>
            <path d='M11.6024 3.14982L4.41868 10.7536C4.14743 11.0423 3.88493 11.6111 3.83243 12.0048L3.50868 14.8398C3.39493 15.8636 4.12993 16.5636 5.14493 16.3886L7.96243 15.9073C8.35618 15.8373 8.90743 15.5486 9.17868 15.2511L16.3624 7.64732C17.6049 6.33482 18.1649 4.83857 16.2312 3.00982C14.3062 1.19857 12.8449 1.83732 11.6024 3.14982Z' stroke={editingAddress ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
            <path d='M10.4033 4.41797C10.7796 6.83297 12.7396 8.67922 15.1721 8.92422' stroke={editingAddress ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
            <path d='M2.625 19.25H18.375' stroke={editingAddress ? '#ffffff' : '#282828'} strokeWidth='1.5' strokeMiterlimit='10' strokeLinecap='round' strokeLinejoin='round' />
          </svg>

        </button>
        {editingAddress
          ? (
          <>
            <label className={styles.label}>Dirección</label>
            <input className={styles.input}
              name='upAddress'
              onChange={onChange}
              title='dirección'
              type='text'
              value={dataForm?.upAddress}
            />
            <label className={styles.label}>Ciudad</label>
            <input className={styles.input} type='text' />
            <label className={styles.label}>País</label>
            <input className={styles.input} type='text' />
          </>
            )
          : (
          <>
            <label className={styles.label}>Dirección</label>
            <p className={styles.value}></p>
            <label className={styles.label}>Ciudad</label>
            <p className={styles.value}></p>
            <label className={styles.label}>País</label>
            <p className={styles.value}>Colombia</p>
          </>
            )}
      </div>
    </div>
  )
}
