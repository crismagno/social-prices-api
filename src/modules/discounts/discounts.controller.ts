import {
	Body,
	Controller,
	Get,
	Param,
	Post,
	Put,
	UsePipes,
	ValidationPipe,
} from '@nestjs/common';

import { ValidationParamsPipe } from '../../shared/pipes/validation-params-pipe';
import {
	ITableStateRequest,
	ITableStateResponse,
} from '../../shared/utils/table/table-state.interface';
import { AuthPayload } from '../auth/decorators/current-user.decorator';
import { IAuthPayload } from '../auth/interfaces/auth.types';
import { DiscountsService } from './discounts.service';
import CreateDiscountDto from './interfaces/dto/createDiscount.dto';
import UpdateDiscountDto from './interfaces/dto/updateDiscount.dto';
import { IDiscount } from './interfaces/discounts.interface';

// Unknown fields are dropped: the owner of a rule is always who is signed in.
const validation = new ValidationPipe({ transform: true, whitelist: true });

@Controller('api/v1/discounts')
export class DiscountsController {
	constructor(private _discountsService: DiscountsService) {}

	@Post('/userTableState')
	@UsePipes(ValidationPipe)
	public async findByUserTableState(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() tableState: ITableStateRequest<IDiscount>,
	): Promise<ITableStateResponse<IDiscount[]>> {
		return await this._discountsService.findByUserTableState(
			authPayload._id,
			tableState,
		);
	}

	/** Every discount of who is signed in: the screen shows them by product. */
	@Get('/user')
	public async findByUser(
		@AuthPayload() authPayload: IAuthPayload,
	): Promise<IDiscount[]> {
		return await this._discountsService.findByUser(authPayload._id);
	}

	@Get('/active')
	public async findActive(
		@AuthPayload() authPayload: IAuthPayload,
	): Promise<IDiscount[]> {
		return await this._discountsService.findActiveByUser(authPayload._id);
	}

	@Get('/:discountId')
	public async findById(
		@AuthPayload() authPayload: IAuthPayload,
		@Param('discountId', ValidationParamsPipe) discountId: string,
	): Promise<IDiscount | null> {
		return await this._discountsService.findById(discountId, authPayload._id);
	}

	@Post('/')
	@UsePipes(validation)
	public async create(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() createDiscountDto: CreateDiscountDto,
	): Promise<IDiscount> {
		return await this._discountsService.create(
			authPayload._id,
			createDiscountDto,
		);
	}

	@Put('/')
	@UsePipes(validation)
	public async update(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() updateDiscountDto: UpdateDiscountDto,
	): Promise<IDiscount> {
		return await this._discountsService.update(
			authPayload._id,
			updateDiscountDto,
		);
	}
}
