import { Skeleton } from '../ui/skeleton';

const NFTSkeletons = () => {
  return (
		<div className="nft-preview pt-[15px] pb-5">
			<div className="flex items-center mx-[44px] gap-[12px]">
				<Skeleton className="h-[42px] w-[42px] rounded-[6.5px] bg-slate-200" />
				<Skeleton className="h-[42px] w-[42px] rounded-[6.5px] bg-slate-200" />
				<Skeleton className="h-[42px] w-[42px] rounded-[6.5px] bg-slate-200" />
			</div>
		</div>
  )
}

export default NFTSkeletons