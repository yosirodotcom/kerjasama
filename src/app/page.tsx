import { getCooperationDataset } from '@/lib/firestore';
import DataTable from '@/components/DataTable';

export const revalidate = 300;

export default async function Home() {
  const { documents, activities, mitras, pengajuan, jurusanProdiMap } = await getCooperationDataset();

  return (
    <main>
      <DataTable
        data={documents}
        activities={activities}
        mitras={mitras}
        pengajuan={pengajuan}
        jurusanProdiMap={jurusanProdiMap}
      />
    </main>
  );
}
