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
import { PromoCodesService } from './promo-codes.service';
import CreatePromoCodeDto from './interfaces/dto/createPromoCode.dto';
import UpdatePromoCodeDto from './interfaces/dto/updatePromoCode.dto';
import { IPromoCode } from './interfaces/promo-codes.interface';

// Unknown fields are dropped: the owner of a rule is always who is signed in.
const validation = new ValidationPipe({ transform: true, whitelist: true });

@Controller('api/v1/promo-codes')
export class PromoCodesController {
	constructor(private _promoCodesService: PromoCodesService) {}

	@Post('/userTableState')
	@UsePipes(ValidationPipe)
	public async findByUserTableState(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() tableState: ITableStateRequest<IPromoCode>,
	): Promise<ITableStateResponse<IPromoCode[]>> {
		return await this._promoCodesService.findByUserTableState(
			authPayload._id,
			tableState,
		);
	}

	@Get('/active')
	public async findActive(
		@AuthPayload() authPayload: IAuthPayload,
	): Promise<IPromoCode[]> {
		return await this._promoCodesService.findActiveByUser(authPayload._id);
	}

	@Get('/:promoCodeId')
	public async findById(
		@AuthPayload() authPayload: IAuthPayload,
		@Param('promoCodeId', ValidationParamsPipe) promoCodeId: string,
	): Promise<IPromoCode | null> {
		return await this._promoCodesService.findById(promoCodeId, authPayload._id);
	}

	@Post('/')
	@UsePipes(validation)
	public async create(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() createPromoCodeDto: CreatePromoCodeDto,
	): Promise<IPromoCode> {
		return await this._promoCodesService.create(
			authPayload._id,
			createPromoCodeDto,
		);
	}

	@Put('/')
	@UsePipes(validation)
	public async update(
		@AuthPayload() authPayload: IAuthPayload,
		@Body() updatePromoCodeDto: UpdatePromoCodeDto,
	): Promise<IPromoCode> {
		return await this._promoCodesService.update(
			authPayload._id,
			updatePromoCodeDto,
		);
	}
}
