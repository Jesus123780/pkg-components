import styles from '../styles.module.css'
import { Text } from '../../../atoms/Text'

export const RestaurantInfo = ({ data = {} }) => {
  return (
    <>
      <Text>Información del Restaurante</Text>
      <>
        <div className={styles.info}>
          <label className={styles.label}>Nombre del Restaurante</label>
          <p className={styles.value}>{data?.storeName}</p>
          <label className={styles.label}>Email del Restaurante</label>
          <p className={styles.value}>{data?.emailStore}</p>
          <label className={styles.label}>Nombre del dueño de la tienda</label>
          <p className={styles.value}>{data?.storeOwner}</p>
          <label className={styles.label}>Teléfono del Restaurante</label>
          <p className={styles.value}>{data?.storePhone}</p>
          <label className={styles.label}>Nit de la {data?.storeName} </label>
          <p className={styles.value}>{data?.NitStore}</p>
          <label className={styles.label}>Location</label>
          <p className={styles.value}>{data?.ULocation}</p>
          <label className={styles.label}>Viaprincipal</label>
          <p className={styles.value}>{data?.Viaprincipal}</p>
          <label className={styles.label}>Dirección del Restaurante</label>
          <p className={styles.value}>{data?.addressStore}</p>
          <label className={styles.label}>banner</label>
          <p className={styles.value}>{data?.banner}</p>
          <label className={styles.label}>Categoría del Restaurante</label>
          <p className={styles.value}>{data?.cateStore?.cName}</p>
          <label className={styles.label}>city</label>
          <p className={styles.value}>{data?.city?.cName}</p>
          <label className={styles.label}>department</label>
          <p className={styles.value}>{data?.department?.dName}</p>
          <label className={styles.label}>description de la tienda</label>
          <p className={styles.value}>{data?.description}</p>
          <label className={styles.label}>pais</label>
          <p className={styles.value}>{data?.pais?.cName}</p>
          <label className={styles.label}>siteWeb</label>
          <p className={styles.value}>{data?.siteWeb}</p>
          <label className={styles.label}>socialRaz</label>
          <p className={styles.value}>{data?.socialRaz}</p>
          <label className={styles.label}>Numero de usuario</label>
          <p className={styles.value}>{data?.uPhoNum}</p>
        </div>
      </>
    </>
  )
}
